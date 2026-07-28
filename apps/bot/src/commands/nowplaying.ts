import { ChatInputCommandInteraction, EmbedBuilder, SlashCommandBuilder } from "discord.js";
import { useMainPlayer } from "discord-player";
import { BotCommand } from "../client";

export const nowplayingCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("nowplaying")
    .setDescription("View detailed info and progress bar of the currently playing track"),

  async execute(interaction: ChatInputCommandInteraction) {
    const player = useMainPlayer();
    if (!player) {
      await interaction.reply({ content: "⚠️ Music system is initializing.", ephemeral: true });
      return;
    }

    const queue = player.nodes.get(interaction.guildId!);
    if (!queue || !queue.isPlaying() || !queue.currentTrack) {
      await interaction.reply({ content: "❌ Nothing is currently playing.", ephemeral: true });
      return;
    }

    const track = queue.currentTrack;
    const progress = queue.node.createProgressBar();

    const embed = new EmbedBuilder()
      .setTitle("🎶 Now Playing")
      .setDescription(`**[${track.title}](${track.url})**\n\n${progress || ""}`)
      .addFields(
        { name: "Artist", value: track.author || "Unknown", inline: true },
        { name: "Duration", value: `\`${track.duration || "N/A"}\``, inline: true },
        { name: "Requested By", value: track.requestedBy ? `<@${track.requestedBy.id}>` : "System", inline: true }
      )
      .setThumbnail(track.thumbnail || null)
      .setColor(0x10b981)
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};

export default nowplayingCommand;
