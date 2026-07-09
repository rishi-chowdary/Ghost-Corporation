import { Guild as DiscordGuild, AuditLogEvent, EmbedBuilder } from "discord.js";
import { Guild, getRedisClient, AuditLog } from "@ghost-corp/database";
import { logger } from "@ghost-corp/shared";

const localNukeCache = new Map<string, number[]>();

export async function handleAntiNuke(
  guild: DiscordGuild,
  eventType: "CHANNEL_DELETE" | "ROLE_DELETE",
  deletedId: string
): Promise<void> {
  const guildId = guild.id;

  // Load Guild Settings
  const dbGuild = await Guild.findOne({ guildId });
  if (!dbGuild || !dbGuild.enabledModules.includes("SHIELD") || !dbGuild.shieldConfig.antiNuke) {
    return;
  }

  // Fetch audit log to identify who performed the action
  const auditType =
    eventType === "CHANNEL_DELETE"
      ? AuditLogEvent.ChannelDelete
      : AuditLogEvent.RoleDelete;

  const auditLogs = await guild.fetchAuditLogs({ type: auditType, limit: 1 }).catch(() => null);
  const entry = auditLogs?.entries.first();
  if (!entry) return;

  const executor = entry.executor;
  if (!executor || executor.id === guild.client.user?.id) return; // Ignore if done by bot itself

  // Bypass if executor is the server owner or whitelisted
  if (executor.id === guild.ownerId || dbGuild.whitelistedUsers.includes(executor.id)) {
    return;
  }

  // Increment audit actions in Redis
  const limitWindow = dbGuild.antiNukeLimits.windowSeconds || 10;
  const limitThreshold =
    eventType === "CHANNEL_DELETE"
      ? dbGuild.antiNukeLimits.channelDeleteLimit
      : dbGuild.antiNukeLimits.roleDeleteLimit;

  let actionCount = 0;
  const key = `nuke:${eventType}:${guildId}:${executor.id}`;

  try {
    const redis = getRedisClient();
    if (redis.status === "ready") {
      actionCount = await redis.incr(key);
      if (actionCount === 1) {
        await redis.expire(key, limitWindow);
      }
    } else {
      actionCount = checkLocalNukeRate(guildId, executor.id, eventType, limitWindow);
    }
  } catch {
    actionCount = checkLocalNukeRate(guildId, executor.id, eventType, limitWindow);
  }

  // If rate limits are breached, trigger containment
  if (actionCount >= limitThreshold) {
    await containCulprit(guild, executor.id, dbGuild, eventType, deletedId);
  }
}

function checkLocalNukeRate(
  guildId: string,
  userId: string,
  eventType: string,
  windowSeconds: number
): number {
  const cacheKey = `${guildId}:${userId}:${eventType}`;
  const now = Date.now();
  const timestamps = localNukeCache.get(cacheKey) || [];

  const recent = timestamps.filter((ts) => now - ts < windowSeconds * 1000);
  recent.push(now);
  localNukeCache.set(cacheKey, recent);

  return recent.length;
}

async function containCulprit(
  guild: DiscordGuild,
  culpritId: string,
  dbGuild: any,
  eventType: "CHANNEL_DELETE" | "ROLE_DELETE",
  deletedId: string
) {
  try {
    const culpritMember = await guild.members.fetch(culpritId).catch(() => null);
    if (!culpritMember) return;

    // Strip culprit roles (quarantine)
    if (culpritMember.manageable) {
      await culpritMember.roles.set([], "Ghost Shield: Anti-Nuke Containment Triggered");
    }

    // Save security alert case
    const alertLog = new AuditLog({
      type: "SECURITY_EVENT",
      guildId: guild.id,
      userId: culpritId,
      action: `ANTI_NUKE_CONTAINMENT: ${eventType}`,
      details: {
        reason: `Exceeded deletion limit of ${eventType} inside configured time frame.`,
        culpritTag: culpritMember.user.tag,
      },
    });
    await alertLog.save();

    // Trigger Snapshot Rollback Recovery
    if (eventType === "CHANNEL_DELETE") {
      await rollbackChannelDeletion(guild, deletedId, dbGuild);
    } else if (eventType === "ROLE_DELETE") {
      await rollbackRoleDeletion(guild, deletedId, dbGuild);
    }

    // Alert server log channel
    if (dbGuild.logsChannelId) {
      const logsChan = await guild.channels.fetch(dbGuild.logsChannelId).catch(() => null);
      if (logsChan?.isTextBased()) {
        const securityEmbed = new EmbedBuilder()
          .setTitle("🚨 Anti-Nuke Containment Executed")
          .setDescription(`Ghost Shield has quarantined an administrator for suspected server destruction.`)
          .addFields(
            { name: "Culprit", value: `${culpritMember.user.tag} (${culpritId})`, inline: true },
            { name: "Trigger Action", value: `${eventType} limit exceeded`, inline: true },
            { name: "Action Taken", value: "All administrative roles removed. Snapshot rollback initiated.", inline: false }
          )
          .setColor(0xbe123c)
          .setTimestamp();
        await logsChan.send({ embeds: [securityEmbed] });
      }
    }
  } catch (err) {
    logger.error({ err }, "Anti-Nuke containment failure");
  }
}

async function rollbackChannelDeletion(guild: DiscordGuild, deletedId: string, dbGuild: any) {
  const snapshot = dbGuild.channelSnapshots.find((c: any) => c.channelId === deletedId);
  if (!snapshot) {
    logger.warn({ channelId: deletedId }, "No snapshot found for deleted channel rollback");
    return;
  }

  try {
    // Recreate channel with original attributes
    await guild.channels.create({
      name: snapshot.name,
      type: snapshot.type,
      parent: snapshot.parentId || null,
      position: snapshot.position,
      permissionOverwrites: snapshot.permissionOverwrites.map((overwrite: any) => ({
        id: overwrite.id,
        type: overwrite.type,
        allow: BigInt(overwrite.allow),
        deny: BigInt(overwrite.deny),
      })),
      reason: "Ghost Shield: Automated Anti-Nuke Recovery Rollback",
    });
    logger.info({ channelName: snapshot.name }, "Successfully rolled back channel deletion");
  } catch (err) {
    logger.error({ err, channelId: deletedId }, "Failed to restore deleted channel snapshot");
  }
}

async function rollbackRoleDeletion(guild: DiscordGuild, deletedId: string, dbGuild: any) {
  const snapshot = dbGuild.roleSnapshots.find((r: any) => r.roleId === deletedId);
  if (!snapshot) {
    logger.warn({ roleId: deletedId }, "No snapshot found for deleted role rollback");
    return;
  }

  try {
    // Recreate role with original attributes
    await guild.roles.create({
      name: snapshot.name,
      color: snapshot.color,
      hoist: snapshot.hoist,
      permissions: BigInt(snapshot.permissions),
      position: snapshot.position,
      mentionable: snapshot.mentionable,
      reason: "Ghost Shield: Automated Anti-Nuke Recovery Rollback",
    });
    logger.info({ roleName: snapshot.name }, "Successfully rolled back role deletion");
  } catch (err) {
    logger.error({ err, roleId: deletedId }, "Failed to restore deleted role snapshot");
  }
}
