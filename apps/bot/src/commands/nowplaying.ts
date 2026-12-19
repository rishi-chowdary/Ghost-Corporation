import { ChatInputCommandInteraction, EmbedBuilder, SlashCommandBuilder } from "discord.js";
import { BotCommand } from "../client";
import { buildMusicControlRow, getQueueSnapshot } from "../services/musicService";

export const nowPlayingCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("nowplaying")
    .setDescription("Show the currently playing song and controls"),
  async execute(interaction: ChatInputCommandInteraction) {
    if (!interaction.guildId) return;
    const snap = getQueueSnapshot(interaction.guildId);
    if (!snap || !snap.current) {
      await interaction.reply({ content: "ℹ️ Nothing is currently playing.", ephemeral: true });
      return;
    }

    const embed = new EmbedBuilder()
      .setTitle(snap.isPaused ? "⏸️ Now Playing (Paused)" : "🎶 Now Playing")
      .setDescription(`**[${snap.current.title}](${snap.current.url})**`)
      .addFields(
        { name: "Duration", value: `\`${snap.current.duration}\``, inline: true },
        { name: "Requested By", value: snap.current.requestedBy, inline: true },
        { name: "Queue", value: `${snap.queue.length} track(s)`, inline: true }
      )
      .setColor(0x10b981)
      .setTimestamp();

    if (snap.current.thumbnail) embed.setThumbnail(snap.current.thumbnail);

    await interaction.reply({
      embeds: [embed],
      components: [buildMusicControlRow(snap.isPaused)],
    });
  },
};

export default nowPlayingCommand;

