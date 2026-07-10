import {
  ChatInputCommandInteraction,
  SlashCommandBuilder,
} from "discord.js";
import { useMainPlayer } from "discord-player";
import { BotCommand } from "../client";

export const stopCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("stop")
    .setDescription("Stop the music and clear the queue"),

  async execute(interaction: ChatInputCommandInteraction) {
    const player = useMainPlayer();
    if (!player) {
      await interaction.reply({ content: "⚠️ Music system is initializing.", ephemeral: true });
      return;
    }

    const queue = player.nodes.get(interaction.guildId!);
    if (!queue || !queue.isPlaying()) {
      await interaction.reply({ content: "❌ Nothing is currently playing.", ephemeral: true });
      return;
    }

    // This stops playback and clears the queue, but doesn't necessarily leave the channel (good for 24/7)
    queue.node.stop();
    await interaction.reply("⏹️ Stopped the music and cleared the queue.");
  },
};

export default stopCommand;
