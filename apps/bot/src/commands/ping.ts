import { ChatInputCommandInteraction, EmbedBuilder, SlashCommandBuilder } from "discord.js";
import { BotCommand } from "../client";
import { EMOJIS } from "../utils/emojis";

export const pingCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Replies with Pong and latency statistics!"),
  async execute(interaction: ChatInputCommandInteraction) {
    const sent = await interaction.reply({
      content: `${EMOJIS.LOADING} Calculating ping latency...`,
      fetchReply: true,
    });
    const latency = sent.createdTimestamp - interaction.createdTimestamp;

    const embed = new EmbedBuilder()
      .setTitle(`${EMOJIS.PING} Network Latency Telemetry`)
      .addFields(
        { name: "Bot Latency", value: `\`${latency}ms\``, inline: true },
        { name: "WebSocket API", value: `\`${interaction.client.ws.ping}ms\``, inline: true },
        { name: "Status", value: `${EMOJIS.SUCCESS} Operational`, inline: true }
      )
      .setColor(0x5865f2)
      .setTimestamp();

    await interaction.editReply({ content: null, embeds: [embed] });
  },
};

export default pingCommand;
