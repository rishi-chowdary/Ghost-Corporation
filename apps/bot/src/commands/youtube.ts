import { ChatInputCommandInteraction, EmbedBuilder, PermissionFlagsBits, SlashCommandBuilder, ChannelType } from "discord.js";
import { Guild } from "@ghost-corp/database";
import { BotCommand } from "../client";
import { logger } from "@ghost-corp/shared";
import { EMOJIS } from "../utils/emojis";


/**
 * Resolves a YouTube channel URL, handle, or username into a standard UC... channel ID.
 */
async function resolveChannelId(input: string): Promise<string | null> {
  const trimmed = input.trim();
  
  // If it's already a standard YouTube Channel ID
  if (/^UC[a-zA-Z0-9_-]{22}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    let targetUrl = trimmed;

    // Handle inputs starting with @ without http prefix (e.g. "@pewdiepie")
    if (trimmed.startsWith("@")) {
      targetUrl = `https://www.youtube.com/${trimmed}`;
    }

    const url = new URL(targetUrl);
    
    // Validate that it's a YouTube domain
    if (!url.hostname.includes("youtube.com") && !url.hostname.includes("youtu.be")) {
      return null;
    }

    // Direct match: youtube.com/channel/UCxxxxxx
    const channelMatch = url.pathname.match(/\/channel\/(UC[a-zA-Z0-9_-]{22})/);
    if (channelMatch) {
      return channelMatch[1];
    }

    // Handles, custom URLs, etc.: Fetch page and extract channel ID from RSS link tag
    const response = await fetch(targetUrl);
    if (response.ok) {
      const html = await response.text();
      const rssMatch = html.match(/channel_id=(UC[a-zA-Z0-9_-]{22})/);
      if (rssMatch) {
        return rssMatch[1];
      }
    }
  } catch (err) {
    logger.debug({ err, input }, "Failed to resolve YouTube channel ID from URL");
  }

  return null;
}

/**
 * Fetches the channel's real name from its RSS feed.
 */
async function fetchChannelName(channelId: string): Promise<string> {
  try {
    const url = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;
    const response = await fetch(url);
    if (response.ok) {
      const xml = await response.text();
      // Extract the header portion of the feed (before the first entry)
      const feedHeader = xml.split("<entry>")[0];
      const match = feedHeader.match(/<title>([^<]+)/);
      if (match) {
        // Decode HTML entities if any (e.g. &amp; -> &)
        return match[1]
          .replace(/&amp;/g, "&")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&quot;/g, '"')
          .replace(/&#039;/g, "'")
          .trim();
      }
    }
  } catch (err) {
    logger.debug({ err, channelId }, "Failed to fetch channel name from RSS feed");
  }
  return "YouTube Channel";
}

export const youtubeCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("youtube")
    .setDescription("Configure YouTube video upload notification links")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .addSubcommand((subcommand) =>
      subcommand
        .setName("add")
        .setDescription("Link a YouTube channel/URL to post uploads in a Discord channel")
        .addStringOption((option) =>
          option
            .setName("channel_link_or_id")
            .setDescription("YouTube URL, Handle, or Channel ID (e.g. youtube.com/@channel or UCxxxxx)")
            .setRequired(true)
        )
        .addChannelOption((option) =>
          option
            .setName("discord_channel")
            .setDescription("The Discord text channel to send notifications to")
            .setRequired(true)
            .addChannelTypes(ChannelType.GuildText)
        )
        .addStringOption((option) =>
          option
            .setName("friendly_name")
            .setDescription("A custom friendly name (optional, defaults to YouTube channel name)")
            .setRequired(false)
        )
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("remove")
        .setDescription("Unlink a YouTube channel/URL from this server")
        .addStringOption((option) =>
          option
            .setName("channel_link_or_id")
            .setDescription("YouTube URL, Handle, or Channel ID to unlink")
            .setRequired(true)
        )
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("list")
        .setDescription("List all linked YouTube channels in this server")
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    const subcommand = interaction.options.getSubcommand();
    const guildId = interaction.guildId!;

    // Defer reply since fetching and parsing external URLs takes a moment
    await interaction.deferReply();

    // Fetch Guild configuration
    let dbGuild = await Guild.findOne({ guildId });
    if (!dbGuild) {
      dbGuild = new Guild({ guildId });
      await dbGuild.save();
    }

    if (subcommand === "add") {
      const userInput = interaction.options.getString("channel_link_or_id", true).trim();
      const discordChannel = interaction.options.getChannel("discord_channel", true);
      const inputFriendlyName = interaction.options.getString("friendly_name")?.trim();

      // Resolve user input to UC channel ID
      const channelId = await resolveChannelId(userInput);

      if (!channelId) {
        await interaction.editReply(
          "⚠️ **Could not resolve YouTube Channel ID.**\n" +
          "Please verify that you provided either a valid channel ID starting with `UC`, a direct channel link (e.g., `https://youtube.com/channel/...`), or a handle link (e.g., `https://youtube.com/@handle`)."
        );
        return;
      }

      // Check if already linked
      const existing = dbGuild.youtubeFeeds.find((f: any) => f.youtubeChannelId === channelId);
      if (existing) {
        await interaction.editReply(
          `⚠️ **YouTube channel is already linked** to <#${existing.discordChannelId}>.`
        );
        return;
      }

      // Automatically fetch the actual channel name if user didn't specify a friendly name
      const friendlyName = inputFriendlyName || await fetchChannelName(channelId);

      // Add to database
      dbGuild.youtubeFeeds.push({
        youtubeChannelId: channelId,
        youtubeChannelName: friendlyName,
        discordChannelId: discordChannel.id,
      });
      await dbGuild.save();

      const embed = new EmbedBuilder()
        .setTitle(`${EMOJIS.YOUTUBE} YouTube Feed Linked`)
        .setDescription(`Successfully linked YouTube uploads to your server.`)
        .addFields(
          { name: "YouTube Channel ID", value: `\`${channelId}\``, inline: true },
          { name: "Channel Name", value: friendlyName, inline: true },
          { name: "Target Channel", value: `<#${discordChannel.id}>`, inline: true }
        )
        .setColor(0xef4444)
        .setFooter({ text: "Ghost Shield Media Sync" })
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });
      return;
    }

    if (subcommand === "remove") {
      const userInput = interaction.options.getString("channel_link_or_id", true).trim();
      const channelId = await resolveChannelId(userInput);

      if (!channelId) {
        await interaction.editReply(
          `${EMOJIS.WARNING} **Could not resolve YouTube Channel.** Please provide a valid channel URL or standard ID.`
        );
        return;
      }

      const initialLength = dbGuild.youtubeFeeds.length;
      dbGuild.youtubeFeeds = dbGuild.youtubeFeeds.filter(
        (f: any) => f.youtubeChannelId !== channelId
      );

      if (dbGuild.youtubeFeeds.length === initialLength) {
        await interaction.editReply(
          `${EMOJIS.WARNING} **No linked channel found** with ID \`${channelId}\` in this server.`
        );
        return;
      }

      await dbGuild.save();

      const embed = new EmbedBuilder()
        .setTitle(`${EMOJIS.YOUTUBE} YouTube Feed Unlinked`)
        .setDescription(`Removed YouTube channel ID \`${channelId}\` from notification targets.`)
        .setColor(0xd97706)
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });
      return;
    }

    if (subcommand === "list") {
      if (!dbGuild.youtubeFeeds || dbGuild.youtubeFeeds.length === 0) {
        await interaction.editReply(
          `${EMOJIS.YOUTUBE} **No YouTube channels are currently linked** to this server. Use \`/youtube add\` to link one.`
        );
        return;
      }

      const listFields = dbGuild.youtubeFeeds.map((feed: any, index: number) => ({
        name: `${index + 1}. ${feed.youtubeChannelName}`,
        value: `**ID:** \`${feed.youtubeChannelId}\`\n**Target:** <#${feed.discordChannelId}>`,
      }));

      const embed = new EmbedBuilder()
        .setTitle(`${EMOJIS.YOUTUBE} Linked YouTube Channels`)
        .setDescription("New uploads from these channels will post automatically to their target channels:")
        .addFields(listFields)
        .setColor(0x3b82f6)
        .setFooter({ text: `Total: ${dbGuild.youtubeFeeds.length} channels` })
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });
      return;
    }

  },
};

export default youtubeCommand;
