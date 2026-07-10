import {
  ChatInputCommandInteraction,
  SlashCommandBuilder,
} from "discord.js";
import { useMainPlayer } from "discord-player";
import { BotCommand } from "../client";

export const skipCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("skip")
    .setDescription("Skip the currently playing song"),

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

    queue.node.skip();
    await interaction.reply("⏭️ Skipped the current track.");
  },
};

export default skipCommand;
