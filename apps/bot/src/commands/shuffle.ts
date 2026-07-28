import { ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";
import { useMainPlayer } from "discord-player";
import { BotCommand } from "../client";

export const shuffleCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("shuffle")
    .setDescription("Shuffle the current music queue"),

  async execute(interaction: ChatInputCommandInteraction) {
    const player = useMainPlayer();
    if (!player) {
      await interaction.reply({ content: "⚠️ Music system is initializing.", ephemeral: true });
      return;
    }

    const queue = player.nodes.get(interaction.guildId!);
    if (!queue || queue.tracks.size < 2) {
      await interaction.reply({ content: "⚠️ At least 2 songs must be in the queue to shuffle.", ephemeral: true });
      return;
    }

    queue.tracks.shuffle();
    await interaction.reply(`🔀 Shuffled **${queue.tracks.size} tracks** in the queue!`);
  },
};

export default shuffleCommand;
