import { Message, PermissionFlagsBits, EmbedBuilder } from "discord.js";
import { Guild, getRedisClient, AuditLog } from "@ghost-corp/database";
import { logger } from "@ghost-corp/shared";

// Local cache fallback in case Redis connection is offline
const localSpamCache = new Map<string, number[]>();

export async function handleAntiSpam(message: Message): Promise<boolean> {
  const { guild, author, content } = message;
  // Ignore our own bot, but DO NOT ignore other bots or webhooks which could be malicious
  if (!guild || author.id === message.client.user?.id) return false;

  const guildId = guild.id;
  const userId = author.id;

  // Fetch Guild Config
  const dbGuild = await Guild.findOne({ guildId });
  if (!dbGuild || !dbGuild.enabledModules.includes("SHIELD")) return false;

  const { shieldConfig } = dbGuild;

  const isOwner = guild.ownerId === author.id;
  const isWhitelisted = dbGuild.whitelistedUsers?.includes(userId) || dbGuild.whitelistedBots?.includes(userId) || false;
  const isAdmin = memberHasPermission(message.member, PermissionFlagsBits.Administrator);

  const isLinkWhitelisted = isOwner || dbGuild.whitelistedLinkUsers?.includes(userId) || false;
  const isExeWhitelisted = isOwner || dbGuild.whitelistedExeUsers?.includes(userId) || false;

  // A. Block malicious attachments (Token Grabbers, executables, malware scripts)
  const BLOCK_EXTENSIONS = [".exe", ".apk", ".scr", ".bat", ".cmd", ".jar", ".msi", ".vbs", ".ps1"];
  const hasBadAttachment = message.attachments.some((attachment) => {
    const filename = attachment.name?.toLowerCase() || "";
    return BLOCK_EXTENSIONS.some((ext) => filename.endsWith(ext));
  });

  if (hasBadAttachment && !isExeWhitelisted) {
    try {
      await message.delete().catch(() => {});
      const warnMsg = await (message.channel as any).send(
        `⚠️ ${author}, executable or package files (\`.exe\`, \`.apk\`, etc.) are blocked to prevent token grabbers / malware.`
      );
      setTimeout(() => warnMsg.delete().catch(() => {}), 6000);

      // Penalty escalation based on Security Mode
      const member = await guild.members.fetch(userId).catch(() => null);
      if (member && member.moderatable) {
        if (dbGuild.securityLevel === "MILITARY") {
          await member.ban({ reason: "Ghost Shield: Executable/APK file upload block in MILITARY mode (Token Grabber prevention)" }).catch(() => {});
        } else {
          await member.timeout(10 * 60 * 1000, "Ghost Shield: Executable/APK file upload block (Anti-Token Grabber)").catch(() => {});
        }
      }

      await logSecurityEvent(guildId, userId, "Malware Attachment Blocked: Executable/APK blocked", {
        fileName: message.attachments.map((a) => a.name).join(", "),
        channelId: message.channel.id,
      });
      return true; // Terminate early
    } catch (err) {
      logger.error({ err }, "Failed to block malicious attachment");
    }
  }

  // A2. Block media attachments (pictures and videos) outside the designated media channel
  const BLOCK_MEDIA_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp", ".gif", ".mp4", ".mov", ".webm", ".avi", ".mkv", ".m4v"];
  const isMediaChannel = message.channel.id === "1524803068682703118";
  const hasMediaAttachment = message.attachments.some((attachment) => {
    const filename = attachment.name?.toLowerCase() || "";
    const contentType = attachment.contentType?.toLowerCase() || "";
    return (
      contentType.startsWith("image/") ||
      contentType.startsWith("video/") ||
      BLOCK_MEDIA_EXTENSIONS.some((ext) => filename.endsWith(ext))
    );
  });

  const hasMediaLink = /(https?:\/\/[^\s]+?\.(png|jpg|jpeg|webp|gif|mp4|mov|webm|avi|mkv))/gi.test(content);

  if ((hasMediaAttachment || hasMediaLink) && !isMediaChannel && !isOwner && !isWhitelisted) {
    try {
      await message.delete().catch(() => {});
      const warnMsg = await (message.channel as any).send(
        `⚠️ ${author}, sending pictures or videos is only allowed in <#1524803068682703118>.`
      );
      setTimeout(() => warnMsg.delete().catch(() => {}), 5000);
      return true; // Terminate early
    } catch (err) {
      logger.error({ err }, "Failed to block media attachment outside media channel");
    }
  }

  // B. Block suspected Token Grabber / Phishing domains
  const GRABBER_REGEX = /(discord(app)?\.(gift|clothing|co|shop|info|link|dev|press|store|fun|site|work|tech|network|digital|online|space|website|me\.uk|click|xyz|claims|app)|discorcl|dlscord|discord-nitro|gift-nitro|free-nitro|steam-nitro|nitro-gift|steamcommunity-intl)/gi;
  const isGrabberLink = GRABBER_REGEX.test(content);

  if (isGrabberLink && !isLinkWhitelisted) {
    try {
      await message.delete().catch(() => {});
      const warnMsg = await (message.channel as any).send(
        `⚠️ ${author}, malicious/phishing links are strictly blocked to protect from token loggers.`
      );
      setTimeout(() => warnMsg.delete().catch(() => {}), 6000);

      // Penalty escalation based on Security Mode
      const member = await guild.members.fetch(userId).catch(() => null);
      if (member && member.moderatable) {
        if (dbGuild.securityLevel === "MILITARY") {
          await member.ban({ reason: "Ghost Shield: Suspected Token Grabber/Phishing Link post in MILITARY mode" }).catch(() => {});
        } else {
          await member.timeout(60 * 60 * 1000, "Ghost Shield: Suspected Token Grabber/Phishing Link post").catch(() => {});
        }
      }

      await logSecurityEvent(guildId, userId, "Token Grabber / Phishing Link Blocked", {
        content,
        channelId: message.channel.id,
      });
      return true; // Terminate early
    } catch (err) {
      logger.error({ err }, "Failed to block grabber link");
    }
  }

  // 1. Anti-Link / Anti-Invite checks
  if (shieldConfig.antiLink || shieldConfig.antiInvite) {
    const hasLink = /(https?:\/\/[^\s]+)/gi.test(content);
    if (hasLink && !isLinkWhitelisted) {
      const isDiscordInvite = /(discord\.(gg|io|me|li)|discordapp\.com\/invite|discord\.com\/invite)/gi.test(content);

      let shouldDelete = false;
      let ruleTriggered = "";

      if (isDiscordInvite && shieldConfig.antiInvite) {
        shouldDelete = true;
        ruleTriggered = "Anti-Invite Protection";
      } else if (shieldConfig.antiLink && !isDiscordInvite) {
        shouldDelete = true;
        ruleTriggered = "Anti-Link Protection";
      }

      if (shouldDelete) {
        try {
          await message.delete();
          const warnMsg = await (message.channel as any).send(
            `⚠️ ${author}, link sharing is restricted on this server (${ruleTriggered}).`
          );
          setTimeout(() => warnMsg.delete().catch(() => {}), 4000);

          // Log security event
          await logSecurityEvent(guildId, userId, `Link deleted: ${ruleTriggered}`, {
            content,
            channelId: message.channel.id,
          });
          return true; // Terminate early as message is deleted
        } catch (err) {
          logger.error({ err }, "Failed to delete unauthorized link");
        }
      }
    }
  }

  // 2. Anti-Spam (Rate check)
  if (shieldConfig.antiSpam) {
    // Bypass if owner, whitelisted, or has admin rights
    if (isOwner || isWhitelisted || isAdmin) {
      return false;
    }
    let spamCount = 0;
    const key = `spam:${guildId}:${userId}`;

    try {
      const redis = getRedisClient();
      if (redis.status === "ready") {
        spamCount = await redis.incr(key);
        if (spamCount === 1) {
          await redis.expire(key, 3); // 3 seconds window
        }
      } else {
        spamCount = checkLocalSpam(guildId, userId);
      }
    } catch {
      spamCount = checkLocalSpam(guildId, userId);
    }

    if (spamCount > 5) {
      try {
        // Delete offending message
        await message.delete().catch(() => {});

        // If it's a webhook spamming, destroy the webhook entirely
        if (message.webhookId) {
          const webhook = await message.fetchWebhook().catch(() => null);
          if (webhook) await webhook.delete("Ghost Shield: Webhook Spam Detected").catch(() => {});
        }

        // Apply automatic 10 minutes timeout (only applies to actual members, not webhooks)
        const member = await guild.members.fetch(userId).catch(() => null);
        if (member && member.moderatable) {
          if (member.user.bot) {
            await member.ban({ reason: "Ghost Shield: Automated Anti-Spam Trigger (Rogue Bot)" });
            
            const alertEmbed = new EmbedBuilder()
              .setTitle("🛡️ Ghost Shield Isolation")
              .setDescription(`Automatically banned ${author} for spamming (Bots cannot be timed out).`)
              .addFields(
                { name: "Reason", value: "Message rate exceeded 5 posts / 3s" },
                { name: "Penalty Applied", value: "Server Ban" }
              )
              .setColor(0xef4444)
              .setTimestamp();
            await (message.channel as any).send({ embeds: [alertEmbed] });
          } else {
            await member.timeout(10 * 60 * 1000, "Ghost Shield: Automated Anti-Spam Trigger");

            const alertEmbed = new EmbedBuilder()
              .setTitle("🛡️ Ghost Shield Isolation")
              .setDescription(`Automatically isolated ${author} for spamming.`)
              .addFields(
                { name: "Reason", value: "Message rate exceeded 5 posts / 3s" },
                { name: "Penalty Applied", value: "10 Minute Timeout" }
              )
              .setColor(0xef4444)
              .setTimestamp();

            await (message.channel as any).send({ embeds: [alertEmbed] });
          }

          // Log security event
          await logSecurityEvent(guildId, userId, "Automated Timeout: Anti-Spam Trigger", {
            action: "TIMEOUT",
            durationMinutes: 10,
          });
        }
        return true;
      } catch (err) {
        logger.error({ err }, "Error applying anti-spam penalty");
      }
    }
  }

  return false;
}

function memberHasPermission(member: any, permission: bigint): boolean {
  if (!member) return false;
  return member.permissions.has(permission);
}

function checkLocalSpam(guildId: string, userId: string): number {
  const cacheKey = `${guildId}:${userId}`;
  const now = Date.now();
  const timestamps = localSpamCache.get(cacheKey) || [];

  // Filter messages older than 3 seconds
  const recent = timestamps.filter((ts) => now - ts < 3000);
  recent.push(now);
  localSpamCache.set(cacheKey, recent);

  return recent.length;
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

    // Broadcast to server log channel
    const dbGuild = await Guild.findOne({ guildId });
    if (dbGuild?.logsChannelId) {
      // Logic to send warning to logs channel will be handled by dispatcher
    }
  } catch (err) {
    logger.error({ err }, "Failed to write security audit log");
  }
}
