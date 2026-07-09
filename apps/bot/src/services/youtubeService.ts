import { Client, EmbedBuilder } from "discord.js";
import { Guild } from "@ghost-corp/database";
import { logger } from "@ghost-corp/shared";

// Poll interval defaults to 5 minutes in milliseconds
const CHECK_INTERVAL_MS = 5 * 60 * 1000; 
let checkInterval: NodeJS.Timeout | null = null;

/**
 * Parses YouTube's public XML RSS feed to extract the latest video details.
 */
async function getLatestVideo(channelId: string): Promise<{ videoId: string; title: string } | null> {
  try {
    const url = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;
    const response = await fetch(url);
    if (!response.ok) {
      logger.debug({ status: response.status, channelId }, "Failed to fetch YouTube RSS feed");
      return null;
    }

    const xml = await response.text();
    
    // Find the first <entry> block (representing the most recent video)
    const entryMatch = xml.match(/<entry>([\s\S]*?)<\/entry>/);
    if (!entryMatch) return null;

    const entryXml = entryMatch[1];

    // Regex extractors for Video ID and Title
    const videoIdMatch = entryXml.match(/<yt:videoId>([^<]+)/);
    const titleMatch = entryXml.match(/<title>([^<]+)/);

    if (!videoIdMatch || !titleMatch) return null;

    return {
      videoId: videoIdMatch[1].trim(),
      title: titleMatch[1].trim(),
    };
  } catch (err) {
    logger.error({ err, channelId }, "Error occurred while fetching/parsing YouTube feed");
    return null;
  }
}

/**
 * Runs the check loop across all guilds with active YouTube links.
 */
export async function checkYoutubeFeeds(client: Client): Promise<void> {
  logger.debug("Running scheduled check on linked YouTube feeds...");

  try {
    // Find all guilds that have at least one YouTube link configured
    const guilds = await Guild.find({ "youtubeFeeds.0": { $exists: true } });
    
    for (const dbGuild of guilds) {
      const discordGuild = await client.guilds.fetch(dbGuild.guildId).catch(() => null);
      if (!discordGuild) continue; // Bot is no longer in this guild

      let guildModified = false;

      for (const feed of dbGuild.youtubeFeeds) {
        const video = await getLatestVideo(feed.youtubeChannelId);
        if (!video) continue;

        const { videoId, title } = video;

        if (!feed.lastVideoId) {
          // Initialize silently on first load to prevent spamming old videos
          feed.lastVideoId = videoId;
          guildModified = true;
          logger.info(
            { channelId: feed.youtubeChannelId, videoId },
            "Initialized YouTube feed tracking silently"
          );
        } else if (feed.lastVideoId !== videoId) {
          // A new video was uploaded!
          feed.lastVideoId = videoId;
          guildModified = true;

          logger.info(
            { channelId: feed.youtubeChannelId, videoId, title },
            "Detected new YouTube upload!"
          );

          // Get Discord text channel
          const targetChannel = await discordGuild.channels.fetch(feed.discordChannelId).catch(() => null);
          if (targetChannel && targetChannel.isTextBased()) {
            const templateTitle = feed.customTitle || "{video_title}";
            const templateMsg = feed.customMessage || "🔔 **{channel_name}** just uploaded a new video!";
            const ping = feed.pingRole ? `${feed.pingRole} ` : "";

            const resolvedTitle = templateTitle
              .replace(/{video_title}/g, title)
              .replace(/{channel_name}/g, feed.youtubeChannelName);

            const resolvedMsg = templateMsg
              .replace(/{channel_name}/g, feed.youtubeChannelName);

            const embed = new EmbedBuilder()
              .setTitle(resolvedTitle)
              .setURL(`https://www.youtube.com/watch?v=${videoId}`)
              .setDescription(`**${feed.youtubeChannelName}** has uploaded a new video! Check it out!`)
              .setImage(`https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`)
              .setColor(0xef4444)
              .setTimestamp()
              .setFooter({ text: "Ghost Shield Media Notification" });

            try {
              await targetChannel.send({
                content: `${ping}${resolvedMsg}\nhttps://www.youtube.com/watch?v=${videoId}`,
                embeds: [embed],
              });
            } catch (sendErr) {
              logger.error(
                { err: sendErr, discordChannelId: feed.discordChannelId },
                "Failed to send YouTube alert message to Discord channel"
              );
            }
          }
        }
      }

      if (guildModified) {
        await dbGuild.save();
      }
    }
  } catch (err) {
    logger.error({ err }, "Error in YouTube feeds polling loop");
  }
}

/**
 * Initializes the YouTube feed tracker interval.
 */
export function initYoutubeTracker(client: Client): void {
  logger.info("Initializing YouTube feed notification tracker service...");

  // Run initial check on startup after a small delay to avoid gateway congestion
  setTimeout(() => {
    checkYoutubeFeeds(client).catch((err) => {
      logger.error({ err }, "Initial YouTube check failed");
    });
  }, 10000);

  // Set interval for periodic checks
  if (checkInterval) {
    clearInterval(checkInterval);
  }

  checkInterval = setInterval(() => {
    checkYoutubeFeeds(client).catch((err) => {
      logger.error({ err }, "YouTube checks interval iteration failed");
    });
  }, CHECK_INTERVAL_MS);
}

/**
 * Safely stops the polling interval (used on shutdown).
 */
export function stopYoutubeTracker(): void {
  if (checkInterval) {
    clearInterval(checkInterval);
    checkInterval = null;
    logger.info("YouTube notification tracker service stopped.");
  }
}
