import { ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";
import { BotCommand } from "../client";

export const pingCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Replies with Pong and latency statistics!"),
  async execute(interaction: ChatInputCommandInteraction) {
    const sent = await interaction.reply({
      content: "Calculating ping latency...",
      fetchReply: true,
    });
    const latency = sent.createdTimestamp - interaction.createdTimestamp;
    await interaction.editReply(
      `Pong! 🏓 Latency: **${latency}ms** | WebSocket API: **${interaction.client.ws.ping}ms**`
    );
  },
};

export default pingCommand;
