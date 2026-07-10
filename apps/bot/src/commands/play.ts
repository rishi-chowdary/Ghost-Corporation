import {
  ChatInputCommandInteraction,
  GuildMember,
  SlashCommandBuilder,
} from "discord.js";
import { useMainPlayer } from "discord-player";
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

    const query = interaction.options.getString("query", true);
    const member = interaction.member as GuildMember;
    const channel = member.voice.channel;

    if (!channel) {
      await interaction.reply({ content: "⚠️ You must be in a voice channel to play music!", ephemeral: true });
      return;
    }

    await interaction.deferReply();

    try {
      const searchResult = await player.search(query, {
        requestedBy: interaction.user,
      });

      if (!searchResult.hasTracks()) {
        await interaction.editReply(`❌ No results found for \`${query}\`.`);
        return;
      }

      const { track } = await player.play(channel, searchResult, {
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

      await interaction.editReply(`⏳ Added **${track.title}** to the queue!`);
    } catch (err: any) {
      logger.error({ err }, "Error playing track");
      await interaction.editReply(`❌ An error occurred: ${err.message}`);
    }
  },
};

export default playCommand;
