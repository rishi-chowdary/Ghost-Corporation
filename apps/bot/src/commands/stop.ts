import { ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";
import { BotCommand } from "../client";
import { cleanupGuildMusic, getQueueSnapshot } from "../services/musicService";

export const stopCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("stop")
    .setDescription("Stop music playback, clear the queue, and disconnect"),
  async execute(interaction: ChatInputCommandInteraction) {
    if (!interaction.guildId) return;
    const snap = getQueueSnapshot(interaction.guildId);
    if (!snap) {
      await interaction.reply({ content: "ℹ️ The bot is not currently playing music.", ephemeral: true });
      return;
    }
    cleanupGuildMusic(interaction.guildId);
    await interaction.reply("⏹️ Stopped playback, cleared the queue, and disconnected.");
  },
};

export default stopCommand;

