import { ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";
import { BotCommand } from "../client";
import { skipTrack } from "../services/musicService";

export const skipCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("skip")
    .setDescription("Skip the currently playing song"),
  async execute(interaction: ChatInputCommandInteraction) {
    if (!interaction.guildId) return;
    const skipped = skipTrack(interaction.guildId);
    if (!skipped) {
      await interaction.reply({ content: "ℹ️ Nothing is currently playing.", ephemeral: true });
      return;
    }
    await interaction.reply(`⏭️ Skipped **${skipped.title}**`);
  },
};

export default skipCommand;

