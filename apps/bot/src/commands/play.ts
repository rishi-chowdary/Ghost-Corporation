import {
  ChatInputCommandInteraction,
  GuildMember,
  SlashCommandBuilder,
} from "discord.js";
import { useMainPlayer, QueryType } from "discord-player";
import { BotCommand } from "../client";
import { logger } from "@ghost-corp/shared";

export const playCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("play")
    .setDescription("Play a song from YouTube, Spotify, etc.")
    .addStringOption((option) =>
      option
        .setName("query")
        .setDescription("The song name or URL")
        .setRequired(true)
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    const player = useMainPlayer();
    if (!player) {
      await interaction.reply({ content: "⚠️ Music system is initializing. Please try again in a moment.", ephemeral: true });
      return;
    }

    let query = interaction.options.getString("query", true);
    
    // Clean YouTube URLs of tracking parameters which break the extractors
    if (query.includes("youtu.be") || query.includes("youtube.com")) {
      query = query.replace(/\?si=[a-zA-Z0-9_-]+(&|$)/, "");
      query = query.replace(/&si=[a-zA-Z0-9_-]+(&|$)/, "&");
      if (query.endsWith("&") || query.endsWith("?")) {
        query = query.slice(0, -1);
      }
    }
    const member = interaction.member as GuildMember;
    const channel = member.voice.channel;

    if (!channel) {
      await interaction.reply({ content: "⚠️ You must be in a voice channel to play music!", ephemeral: true });
      return;
    }

    await interaction.deferReply();

    try {
      const isUrl = query.startsWith("http://") || query.startsWith("https://");
      
      const searchResult = await player.search(query, {
        requestedBy: interaction.user,
        searchEngine: isUrl ? QueryType.AUTO : QueryType.YOUTUBE_SEARCH,
      });

      if (!searchResult.hasTracks()) {
        await interaction.editReply(`❌ No results found for \`${query}\`.`);
        return;
      }

      const { track, queue } = await player.play(channel, searchResult, {
        nodeOptions: {
          metadata: {
            channel: interaction.channel,
            client: interaction.guild?.members.me,
            requestedBy: interaction.user,
          },
          selfDeaf: true,
          leaveOnEmpty: false,
          leaveOnEnd: false,
          leaveOnStop: false,
        },
      });

      if (!queue.node.isPlaying()) {
        await queue.node.play();
      }

      const queuePosition = queue.node.getTrackPosition(track);
      
      if (queuePosition > 0 || queue.currentTrack !== track) {
        await interaction.editReply(`⏳ Added **${track.title}** to the queue! (Position: #${queue.tracks.size})`);
      } else {
        await interaction.editReply(`🎶 Now playing **${track.title}**!`);
      }
    } catch (err: any) {
      logger.error({ err }, "Error playing track");
      await interaction.editReply(`❌ An error occurred: ${err.message}`);
    }
  },
};

export default playCommand;
