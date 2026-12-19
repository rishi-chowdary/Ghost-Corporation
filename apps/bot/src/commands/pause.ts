import { ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";
import { BotCommand } from "../client";
import { togglePause } from "../services/musicService";

export const pauseCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("pause")
    .setDescription("Pause or resume the current song"),
  async execute(interaction: ChatInputCommandInteraction) {
    if (!interaction.guildId) return;
    const res = togglePause(interaction.guildId);
    if (!res) {
      await interaction.reply({ content: "ℹ️ Nothing is currently playing.", ephemeral: true });
      return;
    }
    await interaction.reply(
      res.paused
        ? `⏸️ Paused **${res.track?.title || "track"}**`
        : `▶️ Resumed **${res.track?.title || "track"}**`
    );
  },
};

export default pauseCommand;

