import { Message, EmbedBuilder } from "discord.js";
import { Guild, getRedisClient, AuditLog } from "@ghost-corp/database";
import { logger } from "@ghost-corp/shared";

// Fallback in case Redis is not available
const localSpamOffenses = new Map<string, number>();

export async function handleKeywordFilter(message: Message): Promise<boolean> {
  const { guild, author, content } = message;
  
  if (!guild || author.id === message.client.user?.id || author.bot) return false;

  const guildId = guild.id;
  const userId = author.id;

  try {
    const dbGuild = await Guild.findOne({ guildId });
    if (!dbGuild || !dbGuild.spamFilterConfig || !dbGuild.spamFilterConfig.enabled) {
      return false;
    }

    const { keywords, maxLimit, punishment } = dbGuild.spamFilterConfig;
    if (!keywords || keywords.length === 0) return false;

    const lowerContent = content.toLowerCase();
    
    // Check if message contains any restricted keyword
    const containsKeyword = keywords.some((kw: string) => lowerContent.includes(kw.toLowerCase()));
    
    if (!containsKeyword) return false;

    // Delete message immediately
    await message.delete().catch(() => {});

    // Log the keyword detection event
    const auditLog = new AuditLog({
      type: "SECURITY_EVENT",
      guildId,
      userId,
      action: "KEYWORD_FILTER_TRIGGERED",
      details: {
        content: content,
        channelId: message.channel.id
      }
    });
    await auditLog.save().catch(() => {});

    // Manage Offense Counter
    let currentOffenses = 0;
    const redisKey = `keyword_spam_offenses:${guildId}:${userId}`;

    try {
      const redis = getRedisClient();
      if (redis.status === "ready") {
        currentOffenses = await redis.incr(redisKey);
        // Reset counter every 24 hours automatically
        if (currentOffenses === 1) {
          await redis.expire(redisKey, 86400); 
        }
      } else {
        currentOffenses = incrementLocalOffense(redisKey);
      }
    } catch {
      currentOffenses = incrementLocalOffense(redisKey);
    }

    const member = await guild.members.fetch(userId).catch(() => null);

    // Apply Punishment if Limit Reached
    if (currentOffenses >= maxLimit) {
      // Reset offenses after punishment
      try {
        const redis = getRedisClient();
        if (redis.status === "ready") {
          await redis.del(redisKey);
        } else {
          localSpamOffenses.delete(redisKey);
        }
      } catch {
        localSpamOffenses.delete(redisKey);
      }

      if (member && member.moderatable) {
        if (punishment === "BAN") {
          await member.ban({ reason: "Ghost Moderation: Repeated use of restricted keywords" }).catch(() => {});
        } else if (punishment === "KICK") {
          await member.kick("Ghost Moderation: Repeated use of restricted keywords").catch(() => {});
        } else if (punishment === "MUTE") {
          await member.timeout(60 * 60 * 1000, "Ghost Moderation: Repeated use of restricted keywords").catch(() => {});
        }

        const alertEmbed = new EmbedBuilder()
          .setTitle("🛡️ Moderation System")
          .setDescription(`**${author}** has been automatically punished for repeated use of restricted keywords.`)
          .addFields(
            { name: "Penalty Applied", value: punishment }
          )
          .setColor(0xef4444)
          .setTimestamp();

        await (message.channel as any).send({ embeds: [alertEmbed] }).catch(() => {});
      }
    } else {
      // Send Warning
      const warnEmbed = new EmbedBuilder()
        .setTitle("⚠️ Restricted Word Used")
        .setDescription(`**${author}**, your message was deleted because it contained a restricted keyword.`)
        .addFields(
          { name: "Warning", value: `Offense ${currentOffenses} / ${maxLimit}` }
        )
        .setColor(0xf59e0b)
        .setTimestamp();
        
      const warnMsg = await (message.channel as any).send({ embeds: [warnEmbed] }).catch(() => null);
      if (warnMsg) {
        setTimeout(() => warnMsg.delete().catch(() => {}), 5000);
      }
    }

    return true; // Message was filtered

  } catch (err) {
    logger.error({ err }, "Error in Keyword Spam Filter");
    return false;
  }
}

function incrementLocalOffense(key: string): number {
  const count = (localSpamOffenses.get(key) || 0) + 1;
  localSpamOffenses.set(key, count);
  // Basic cleanup could be done here, but for fallback it's fine
  return count;
}
