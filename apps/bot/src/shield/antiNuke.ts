import { Guild as DiscordGuild, AuditLogEvent, EmbedBuilder } from "discord.js";
import { Guild, getRedisClient, AuditLog } from "@ghost-corp/database";
import { logger } from "@ghost-corp/shared";

const localNukeCache = new Map<string, number[]>();

export type AntiNukeEvent = 
  | "CHANNEL_DELETE" | "CHANNEL_CREATE" | "CHANNEL_UPDATE"
  | "ROLE_DELETE" | "ROLE_CREATE" | "ROLE_UPDATE"
  | "MEMBER_KICK" | "MEMBER_BAN" | "BOT_ADD" | "GUILD_UPDATE";

export async function handleAntiNuke(
  guild: DiscordGuild,
  eventType: AntiNukeEvent,
  targetId: string
): Promise<void> {
  const guildId = guild.id;

  // Load Guild Settings
  const dbGuild = await Guild.findOne({ guildId });
  if (!dbGuild || !dbGuild.enabledModules.includes("SHIELD") || !dbGuild.shieldConfig.antiNuke) {
    return;
  }

  // Determine audit log type
  const auditTypeMap: Record<AntiNukeEvent, AuditLogEvent> = {
    CHANNEL_DELETE: AuditLogEvent.ChannelDelete,
    CHANNEL_CREATE: AuditLogEvent.ChannelCreate,
    CHANNEL_UPDATE: AuditLogEvent.ChannelUpdate,
    ROLE_DELETE: AuditLogEvent.RoleDelete,
    ROLE_CREATE: AuditLogEvent.RoleCreate,
    ROLE_UPDATE: AuditLogEvent.RoleUpdate,
    MEMBER_KICK: AuditLogEvent.MemberKick,
    MEMBER_BAN: AuditLogEvent.MemberBanAdd,
    BOT_ADD: AuditLogEvent.BotAdd,
    GUILD_UPDATE: AuditLogEvent.GuildUpdate,
  };

  const auditType = auditTypeMap[eventType];
  const auditLogs = await guild.fetchAuditLogs({ type: auditType, limit: 5 }).catch(() => null);
  if (!auditLogs) return;

  const entry = auditLogs.entries.find(e => {
    const isTargetMatch = e.targetId === targetId || (e.target as any)?.id === targetId;
    const isRecent = Date.now() - e.createdTimestamp < 30000;
    return isTargetMatch && isRecent;
  });

  if (!entry) return;

  const executor = entry.executor;
  if (!executor || executor.id === guild.client.user?.id) return; // Ignore if done by bot itself

  // Bypass if executor is the server owner
  if (executor.id === guild.ownerId) {
    return;
  }

  const isWhitelisted = dbGuild.whitelistedUsers.includes(executor.id) || (dbGuild.whitelistedBots && dbGuild.whitelistedBots.includes(executor.id));

  let limitThreshold = 1; // Default low threshold if mapping fails
  const limits = dbGuild.antiNukeLimits;
  
  if (eventType.includes("CHANNEL_DELETE")) limitThreshold = limits.channelDeleteLimit;
  else if (eventType.includes("CHANNEL_CREATE")) limitThreshold = limits.channelCreateLimit;
  else if (eventType.includes("CHANNEL_UPDATE")) limitThreshold = limits.channelCreateLimit;
  else if (eventType.includes("ROLE_DELETE")) limitThreshold = limits.roleDeleteLimit;
  else if (eventType.includes("ROLE_CREATE")) limitThreshold = limits.roleCreateLimit;
  else if (eventType.includes("ROLE_UPDATE")) limitThreshold = limits.roleCreateLimit;
  else if (eventType.includes("MEMBER_KICK")) limitThreshold = limits.kickLimit;
  else if (eventType.includes("MEMBER_BAN")) limitThreshold = limits.banLimit;
  else if (eventType.includes("BOT_ADD")) limitThreshold = limits.botAddLimit;
  else if (eventType.includes("GUILD_UPDATE")) limitThreshold = 1;

  let shouldPunish = false;

  // Non-whitelisted users are punished IMMEDIATELY
  if (!isWhitelisted) {
    shouldPunish = true;
  } else {
    // Whitelisted users are rate-limited
    const limitWindow = limits.windowSeconds || 10;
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

    if (actionCount >= limitThreshold) {
      shouldPunish = true;
    }
  }

  // Trigger containment
  if (shouldPunish) {
    await containCulprit(guild, executor.id, dbGuild, eventType, targetId, isWhitelisted);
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
  eventType: AntiNukeEvent,
  targetId: string,
  wasWhitelisted: boolean
) {
  try {
    const culpritMember = await guild.members.fetch(culpritId).catch(() => null);
    
    let actionTaken = "None";
    const punishment = dbGuild.antiNukeLimits?.punishment || "STRIP_ROLES";

    if (culpritMember && culpritMember.manageable) {
      if (punishment === "BAN") {
        await culpritMember.ban({ reason: "Ghost Shield: Anti-Nuke Containment Triggered" });
        actionTaken = "Banned from server";
      } else if (punishment === "KICK") {
        await culpritMember.kick("Ghost Shield: Anti-Nuke Containment Triggered");
        actionTaken = "Kicked from server";
      } else {
        await culpritMember.roles.set([], "Ghost Shield: Anti-Nuke Containment Triggered");
        actionTaken = "All administrative roles removed";
      }
    }

    // Save security alert case
    const alertLog = new AuditLog({
      type: "SECURITY_EVENT",
      guildId: guild.id,
      userId: culpritId,
      action: `ANTI_NUKE_CONTAINMENT: ${eventType}`,
      details: {
        reason: wasWhitelisted 
          ? `Whitelisted user exceeded rate limit of ${eventType}.` 
          : `Unauthorized (non-whitelisted) user attempted ${eventType}.`,
        culpritTag: culpritMember?.user.tag || culpritId,
      },
    });
    await alertLog.save();

    // Trigger Rollback Recovery
    if (eventType === "CHANNEL_DELETE") {
      await rollbackChannelDeletion(guild, targetId, dbGuild);
    } else if (eventType === "ROLE_DELETE") {
      await rollbackRoleDeletion(guild, targetId, dbGuild);
    } else if (eventType === "MEMBER_BAN") {
      await guild.bans.remove(targetId, "Ghost Shield: Automated Anti-Nuke Recovery Rollback").catch(() => null);
    } else if (eventType === "BOT_ADD") {
      const bot = await guild.members.fetch(targetId).catch(() => null);
      if (bot) await bot.kick("Ghost Shield: Unauthorized Bot Addition");
    } else if (eventType === "CHANNEL_CREATE") {
      const channel = await guild.channels.fetch(targetId).catch(() => null);
      if (channel) await channel.delete("Ghost Shield: Unauthorized Channel Creation");
    } else if (eventType === "ROLE_CREATE") {
      const role = await guild.roles.fetch(targetId).catch(() => null);
      if (role) await role.delete("Ghost Shield: Unauthorized Role Creation");
    }

    // Alert server log channel
    if (dbGuild.logsChannelId) {
      const logsChan = await guild.channels.fetch(dbGuild.logsChannelId).catch(() => null);
      if (logsChan?.isTextBased()) {
        const securityEmbed = new EmbedBuilder()
          .setTitle("🚨 Anti-Nuke Containment Executed")
          .setDescription(`Ghost Shield has neutralized a threat actor for suspected server destruction or unauthorized actions.`)
          .addFields(
            { name: "Culprit", value: `${culpritMember?.user.tag || culpritId} (${culpritId})`, inline: true },
            { name: "Trigger Action", value: `${eventType}`, inline: true },
            { name: "Action Taken", value: `${actionTaken}. Snapshot rollback initiated (if applicable).`, inline: false },
            { name: "Context", value: wasWhitelisted ? "Whitelisted user exceeded rate limits." : "Non-whitelisted user attempted unauthorized action.", inline: false }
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
  const snapshot = dbGuild.channelSnapshots?.find((c: any) => c.channelId === deletedId);
  if (!snapshot) {
    logger.warn({ channelId: deletedId }, "No snapshot found for deleted channel rollback");
    return;
  }

  try {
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
  const snapshot = dbGuild.roleSnapshots?.find((r: any) => r.roleId === deletedId);
  if (!snapshot) {
    logger.warn({ roleId: deletedId }, "No snapshot found for deleted role rollback");
    return;
  }

  try {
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
