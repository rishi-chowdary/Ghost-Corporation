import { ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";
import { useMainPlayer } from "discord-player";
import { BotCommand } from "../client";

export const seekCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("seek")
    .setDescription("Seek to a specific timestamp in the current song (e.g. 1:30 or 90)")
    .addStringOption((opt) =>
      opt
        .setName("time")
        .setDescription("Timestamp in format mm:ss or total seconds")
        .setRequired(true)
    ),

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

    const timeStr = interaction.options.getString("time", true).trim();
    let seconds = 0;

    if (timeStr.includes(":")) {
      const parts = timeStr.split(":").map(Number);
      if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        seconds = parts[0] * 60 + parts[1];
      } else if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
        seconds = parts[0] * 3600 + parts[1] * 60 + parts[2];
      }
    } else {
      seconds = parseInt(timeStr, 10);
    }

    if (isNaN(seconds) || seconds < 0) {
      await interaction.reply({ content: "⚠️ Invalid timestamp format. Use `mm:ss` (e.g., `1:30`) or total seconds.", ephemeral: true });
      return;
    }

    const ms = seconds * 1000;
    await queue.node.seek(ms);
    await interaction.reply(`⏩ Seeked to **${timeStr}**.`);
  },
};

export default seekCommand;
