import { ChatInputCommandInteraction, EmbedBuilder, SlashCommandBuilder } from "discord.js";
import { useMainPlayer } from "discord-player";
import { BotCommand } from "../client";

export const queueCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("queue")
    .setDescription("Display the current music queue and now playing song"),

  async execute(interaction: ChatInputCommandInteraction) {
    const player = useMainPlayer();
    if (!player) {
      await interaction.reply({ content: "⚠️ Music system is initializing.", ephemeral: true });
      return;
    }

    const queue = player.nodes.get(interaction.guildId!);
    if (!queue || (!queue.isPlaying() && queue.tracks.size === 0)) {
      await interaction.reply({ content: "❌ Nothing is currently playing and queue is empty.", ephemeral: true });
      return;
    }

    const currentTrack = queue.currentTrack;
    const tracks = queue.tracks.toArray();

    const embed = new EmbedBuilder()
      .setTitle("🎶 Server Music Queue")
      .setColor(0x10b981)
      .setTimestamp();

    if (currentTrack) {
      embed.addFields({
        name: "Now Playing",
        value: `**[${currentTrack.title}](${currentTrack.url})** (\`${currentTrack.duration || "N/A"}\`)\nRequested by: ${currentTrack.requestedBy ? `<@${currentTrack.requestedBy.id}>` : "System"}`,
      });
    }

    if (tracks.length === 0) {
      embed.addFields({ name: "Up Next", value: "No upcoming tracks in queue." });
    } else {
      const upcoming = tracks
        .slice(0, 10)
        .map((t, i) => `**${i + 1}.** [${t.title}](${t.url}) (\`${t.duration || "N/A"}\`)`)
        .join("\n");

      embed.addFields({
        name: `Up Next (${tracks.length} track${tracks.length > 1 ? "s" : ""})`,
        value: upcoming,
      });
    }

    await interaction.reply({ embeds: [embed] });
  },
};

export default queueCommand;
