import { ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";
import { useMainPlayer } from "discord-player";
import { BotCommand } from "../client";

export const resumeCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("resume")
    .setDescription("Resume paused music playback"),

  async execute(interaction: ChatInputCommandInteraction) {
    const player = useMainPlayer();
    if (!player) {
      await interaction.reply({ content: "⚠️ Music system is initializing.", ephemeral: true });
      return;
    }

    const queue = player.nodes.get(interaction.guildId!);
    if (!queue) {
      await interaction.reply({ content: "❌ No active queue in this server.", ephemeral: true });
      return;
    }

    const resumed = queue.node.resume();
    if (resumed) {
      await interaction.reply("▶️ Resumed music playback!");
    } else {
      await interaction.reply({ content: "⚠️ Playback is not paused.", ephemeral: true });
    }
  },
};

export default resumeCommand;
