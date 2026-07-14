import { GuildMember, EmbedBuilder } from "discord.js";
import { Guild, getRedisClient, AuditLog } from "@ghost-corp/database";
import { logger } from "@ghost-corp/shared";

const localJoinCache = new Map<string, number[]>();

export async function handleAntiRaid(member: GuildMember): Promise<void> {
  const { guild, user } = member;
  const guildId = guild.id;

  const dbGuild = await Guild.findOne({ guildId });
  if (!dbGuild || !dbGuild.enabledModules.includes("SHIELD")) return;

  const { shieldConfig } = dbGuild;

  // 1. Account Age Gate Check (configurable via dashboard)
  const ageGate = dbGuild.accountAgeGate;
  if (ageGate?.enabled) {
    const minAgeDays = ageGate.minAgeDays ?? 2;
    const minAgeMs = minAgeDays * 24 * 60 * 60 * 1000;
    const accountAge = Date.now() - user.createdTimestamp;

    if (accountAge < minAgeMs) {
      try {
        // Warn member in DM
        try {
          const dmEmbed = new EmbedBuilder()
            .setTitle("🛡️ Ghost Shield – Account Age Gate")
            .setDescription(`Your join request to **${guild.name}** was denied because your account is less than **${minAgeDays} day${minAgeDays !== 1 ? "s" : ""}** old.`)
            .setColor(0xef4444)
            .setTimestamp();
          await user.send({ embeds: [dmEmbed] });
        } catch {
          logger.warn({ userId: user.id }, "Could not send Age-Gate DM");
        }

        // Kick the under-age account
        await member.kick(`Ghost Shield: Account Age Gate (account < ${minAgeDays}d old)`);

        // Log security alert
        await logSecurityEvent(guildId, user.id, "Account Age Gate – Member Kicked", {
          userTag: user.tag,
          accountCreated: new Date(user.createdTimestamp).toISOString(),
          requiredDays: minAgeDays,
        });
        return; // Halt further join hooks
      } catch (err) {
        logger.error({ err, userId: user.id }, "Failed to kick under-age account");
      }
    }
  }

  // 2. Alt Detection Check (legacy antiRaid flag)
  if (shieldConfig.antiRaid) {
    const minAccountAgeMs = 48 * 60 * 60 * 1000; // 48 hours fallback
    const accountAge = Date.now() - user.createdTimestamp;

    if (accountAge < minAccountAgeMs) {
      try {
        // Warn member in DM
        try {
          const dmEmbed = new EmbedBuilder()
            .setTitle("🛡️ Ghost Shield Captcha/Alt Warning")
            .setDescription(`Your join request to **${guild.name}** was denied because your account is less than 48 hours old.`)
            .setColor(0xef4444)
            .setTimestamp();
          await user.send({ embeds: [dmEmbed] });
        } catch {
          logger.warn({ userId: user.id }, "Could not send Alt-Detection DM");
        }

        // Kick the alt account
        await member.kick("Ghost Shield: Alt Detection (Account age < 48h)");

        // Log security alert
        await logSecurityEvent(guildId, user.id, "Alt Account Intercepted", {
          userTag: user.tag,
          accountCreated: new Date(user.createdTimestamp).toISOString(),
        });
        return; // Halt further join hooks
      } catch (err) {
        logger.error({ err, userId: user.id }, "Failed to kick alt account");
      }
    }
  }


  // 2. Raid Detection (Join Velocity)
  if (shieldConfig.antiRaid) {
    let joinCount = 0;
    const key = `joins:${guildId}`;

    try {
      const redis = getRedisClient();
      if (redis.status === "ready") {
        joinCount = await redis.incr(key);
        if (joinCount === 1) {
          await redis.expire(key, 5); // 5 seconds window
        }
      } else {
        joinCount = checkLocalJoins(guildId);
      }
    } catch {
      joinCount = checkLocalJoins(guildId);
    }

    // Threshold: > 5 members joining in 5 seconds
    if (joinCount > 5) {
      await triggerEmergencyLockdown(member);
    }
  }
}

function checkLocalJoins(guildId: string): number {
  const now = Date.now();
  const joins = localJoinCache.get(guildId) || [];
  const recent = joins.filter((ts) => now - ts < 5000);
  recent.push(now);
  localJoinCache.set(guildId, recent);
  return recent.length;
}

async function triggerEmergencyLockdown(member: GuildMember) {
  const { guild } = member;
  const guildId = guild.id;

  try {
    // Read Guild settings to check if lockdown is already active
    const dbGuild = await Guild.findOne({ guildId });
    if (!dbGuild || dbGuild.lockdownActive) return;

    // Set lockdown active in database
    dbGuild.lockdownActive = true;
    await dbGuild.save();

    // Lockdown all text channels for @everyone
    const everyoneRole = guild.roles.everyone;
    const textChannels = guild.channels.cache.filter((c) => c.isTextBased());

    for (const [_, channel] of textChannels) {
      if ("permissionOverwrites" in channel) {
        await channel.permissionOverwrites.edit(everyoneRole.id, {
          SendMessages: false,
        }, { reason: "Ghost Shield: Emergency Raid Lockdown" }).catch(() => {});
      }
    }

    // Write audit log
    await logSecurityEvent(guildId, member.id, "EMERGENCY LOCKDOWN ENGAGED", {
      reason: "High velocity join rates detected (Mass Raid)",
      triggeredByUserId: member.id,
    });

    // Alert server log channel
    if (dbGuild.logsChannelId) {
      const logsChan = await guild.channels.fetch(dbGuild.logsChannelId).catch(() => null);
      if (logsChan?.isTextBased()) {
        const lockdownEmbed = new EmbedBuilder()
          .setTitle("🚨 Emergency Lockdown Engaged")
          .setDescription("A mass join pattern was intercepted. All text channel permissions have been suspended.")
          .addFields(
            { name: "Trigger", value: "More than 5 joins / 5s", inline: true },
            { name: "Action Taken", value: "Suspended SendMessages for @everyone", inline: true }
          )
          .setColor(0xe11d48)
          .setTimestamp();
        await logsChan.send({ embeds: [lockdownEmbed] });
      }
    }
  } catch (err) {
    logger.error({ err }, "Failed to execute emergency lockdown");
  }
}

async function logSecurityEvent(
  guildId: string,
  userId: string,
  action: string,
  details: Record<string, any>
) {
  try {
    const log = new AuditLog({
      type: "SECURITY_EVENT",
      guildId,
      userId,
      action,
      details,
    });
    await log.save();
  } catch (err) {
    logger.error({ err }, "Failed to save security logs");
  }
}
