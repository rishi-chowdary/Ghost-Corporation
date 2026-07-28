import { ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";
import { useMainPlayer, QueueRepeatMode } from "discord-player";
import { BotCommand } from "../client";

export const loopCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("loop")
    .setDescription("Toggle music loop modes")
    .addIntegerOption((opt) =>
      opt
        .setName("mode")
        .setDescription("Loop mode selection")
        .setRequired(true)
        .addChoices(
          { name: "Off", value: QueueRepeatMode.OFF },
          { name: "Track (Single)", value: QueueRepeatMode.TRACK },
          { name: "Queue (Entire Queue)", value: QueueRepeatMode.QUEUE },
          { name: "Autoplay (Smart recommendations)", value: QueueRepeatMode.AUTOPLAY }
        )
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

    const mode = interaction.options.getInteger("mode", true);
    queue.setRepeatMode(mode as QueueRepeatMode);


    const modeNames: Record<number, string> = {
      [QueueRepeatMode.OFF]: "Disabled ❌",
      [QueueRepeatMode.TRACK]: "Repeat Single Track 🔂",
      [QueueRepeatMode.QUEUE]: "Repeat Queue 🔁",
      [QueueRepeatMode.AUTOPLAY]: "Autoplay Recommendations 🤖",
    };

    await interaction.reply(`🔁 Loop mode set to: **${modeNames[mode]}**`);
  },
};

export default loopCommand;
