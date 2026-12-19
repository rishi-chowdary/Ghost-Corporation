import { ChatInputCommandInteraction, EmbedBuilder, SlashCommandBuilder } from "discord.js";
import { BotCommand } from "../client";
import { getQueueSnapshot } from "../services/musicService";

export const queueCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("queue")
    .setDescription("Show the current music queue"),
  async execute(interaction: ChatInputCommandInteraction) {
    if (!interaction.guildId) return;
    const snap = getQueueSnapshot(interaction.guildId);
    if (!snap || (!snap.current && snap.queue.length === 0)) {
      await interaction.reply({ content: "📭 The music queue is currently empty.", ephemeral: true });
      return;
    }

    const upcoming = snap.queue
      .slice(0, 15)
      .map((t, idx) => `**${idx + 1}.** [${t.title}](${t.url}) \`(${t.duration})\` — ${t.requestedBy}`)
      .join("\n");

    const embed = new EmbedBuilder()
      .setTitle("📜 Server Music Queue")
      .setColor(0x5865f2)
      .addFields({
        name: snap.isPaused ? "⏸️ Now Playing (Paused)" : "🎶 Now Playing",
        value: snap.current
          ? `[${snap.current.title}](${snap.current.url}) \`(${snap.current.duration})\` — ${snap.current.requestedBy}`
          : "None",
      })
      .setDescription(
        upcoming
          ? `**Up Next (${snap.queue.length} total):**\n${upcoming}${
              snap.queue.length > 15 ? `\n*...and ${snap.queue.length - 15} more*` : ""
            }`
          : "*No upcoming songs in queue.*"
      )
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};

export default queueCommand;

