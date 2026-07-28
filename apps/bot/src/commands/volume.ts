import { ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";
import { useMainPlayer } from "discord-player";
import { BotCommand } from "../client";

export const volumeCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("volume")
    .setDescription("Adjust or view music playback volume (0-100%)")
    .addIntegerOption((opt) =>
      opt
        .setName("amount")
        .setDescription("Volume level percentage (0 to 100)")
        .setMinValue(0)
        .setMaxValue(100)
        .setRequired(false)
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

    const amount = interaction.options.getInteger("amount");
    if (amount === null) {
      await interaction.reply(`🔊 Current playback volume is **${queue.node.volume}%**.`);
      return;
    }

    queue.node.setVolume(amount);
    await interaction.reply(`🔊 Volume set to **${amount}%**.`);
  },
};

export default volumeCommand;
