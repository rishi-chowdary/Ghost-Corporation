import {
  ChatInputCommandInteraction,
  PermissionFlagsBits,
  SlashCommandBuilder,
  ChannelType,
} from "discord.js";
import { BotCommand } from "../client";
import { cleanCommand } from "./clean";

export const deleteCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("delete")
    .setDescription("Bulk delete messages in a channel, optionally filtered by a specific user")
    .addStringOption((option) =>
      option
        .setName("period")
        .setDescription("Delete messages sent within this time period")
        .setRequired(true)
        .addChoices(
          { name: "Last 1 Hour", value: "1h" },
          { name: "Last 1 Day", value: "1d" },
          { name: "Last 1 Week", value: "1w" },
          { name: "Last 1 Month", value: "1mo" },
          { name: "Last 1 Year", value: "1y" }
        )
    )
    .addChannelOption((option) =>
      option
        .setName("channel")
        .setDescription("The channel to delete messages from (defaults to current channel)")
        .addChannelTypes(
          ChannelType.GuildText,
          ChannelType.GuildVoice,
          ChannelType.GuildStageVoice,
          ChannelType.GuildAnnouncement
        )
        .setRequired(false)
    )
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("Select a specific user whose messages to delete (optional)")
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .setDMPermission(false),

  async execute(interaction: ChatInputCommandInteraction) {
    return cleanCommand.execute(interaction);
  },
};

export default deleteCommand;
