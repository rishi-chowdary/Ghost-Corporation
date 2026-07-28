import { ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";
import { useMainPlayer } from "discord-player";
import { BotCommand } from "../client";

export const clearCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("clear")
    .setDescription("Clear all upcoming tracks from the queue without stopping current song"),

  async execute(interaction: ChatInputCommandInteraction) {
    const player = useMainPlayer();
    if (!player) {
      await interaction.reply({ content: "⚠️ Music system is initializing.", ephemeral: true });
      return;
    }

    const queue = player.nodes.get(interaction.guildId!);
    if (!queue || queue.tracks.size === 0) {
      await interaction.reply({ content: "⚠️ The queue is already empty.", ephemeral: true });
      return;
    }

    const count = queue.tracks.size;
    queue.tracks.clear();
    await interaction.reply(`🧹 Cleared **${count} tracks** from the queue.`);
  },
};

export default clearCommand;
