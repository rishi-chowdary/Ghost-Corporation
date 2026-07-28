import {
  ChatInputCommandInteraction,
  EmbedBuilder,
  PermissionFlagsBits,
  SlashCommandBuilder,
  TextChannel,
  ChannelType,
} from "discord.js";
import { AuditLog, Guild } from "@ghost-corp/database";
import { BotCommand } from "../client";
import { logger } from "@ghost-corp/shared";
import { EMOJIS } from "../utils/emojis";


// Time period definitions in milliseconds
const TIME_PERIODS: Record<string, { label: string; ms: number }> = {
  "1h": { label: "1 hour", ms: 60 * 60 * 1000 },
  "1d": { label: "1 day", ms: 24 * 60 * 60 * 1000 },
  "1w": { label: "1 week", ms: 7 * 24 * 60 * 60 * 1000 },
  "1mo": { label: "1 month", ms: 30 * 24 * 60 * 60 * 1000 },
  "1y": { label: "1 year", ms: 365 * 24 * 60 * 60 * 1000 },
};

// Discord only allows bulk-delete for messages under 14 days old.
// For older messages, we must delete individually (slower but works).
const BULK_DELETE_LIMIT_MS = 14 * 24 * 60 * 60 * 1000;

export const cleanCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("clean")
    .setDescription("Bulk delete messages in a channel within a specified time period")
    .addChannelOption((option) =>
      option
        .setName("channel")
        .setDescription("The channel to clean messages from")
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true)
    )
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
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .setDMPermission(false),

  async execute(interaction: ChatInputCommandInteraction) {
    const targetChannel = interaction.options.getChannel("channel", true);
    const periodKey = interaction.options.getString("period", true);
    const period = TIME_PERIODS[periodKey];
    const guildId = interaction.guildId!;

    if (!period) {
      await interaction.reply({ content: "Invalid time period specified.", ephemeral: true });
      return;
    }

    // Defer — bulk deletion can take time
    await interaction.deferReply({ ephemeral: true });

    try {
      const channel = await interaction.guild?.channels.fetch(targetChannel.id);
      if (!channel || channel.type !== ChannelType.GuildText) {
        await interaction.editReply("⚠️ That channel does not exist or is not a text channel.");
        return;
      }

      const textChannel = channel as TextChannel;
      const cutoffTime = Date.now() - period.ms;
      const isBulkEligible = period.ms <= BULK_DELETE_LIMIT_MS;

      let totalDeleted = 0;
      let hasMore = true;
      let lastMessageId: string | undefined = undefined;

      // Paginate through messages in batches of 100
      while (hasMore) {
        const fetchOptions: { limit: number; before?: string } = { limit: 100 };
        if (lastMessageId) fetchOptions.before = lastMessageId;

        const messages = await textChannel.messages.fetch(fetchOptions);
        if (messages.size === 0) {
          hasMore = false;
          break;
        }

        // Filter messages within the cutoff time
        const toDelete = messages.filter(
          (msg) => msg.createdTimestamp >= cutoffTime
        );

        if (toDelete.size === 0) {
          // All remaining messages are older than cutoff — stop
          hasMore = false;
          break;
        }

        if (isBulkEligible && period.ms <= BULK_DELETE_LIMIT_MS) {
          // Use Discord's bulk delete (max 100, only for messages < 14 days old)
          const bulkDeletable = toDelete.filter(
            (msg) => Date.now() - msg.createdTimestamp < BULK_DELETE_LIMIT_MS
          );

          if (bulkDeletable.size > 0) {
            await textChannel.bulkDelete(bulkDeletable, true);
            totalDeleted += bulkDeletable.size;
          }

          // Any that didn't qualify (edge case) delete individually
          const nonBulk = toDelete.filter(
            (msg) => Date.now() - msg.createdTimestamp >= BULK_DELETE_LIMIT_MS
          );
          for (const [, msg] of nonBulk) {
            await msg.delete().catch(() => null);
            totalDeleted++;
            // Small delay to avoid rate limits
            await new Promise((resolve) => setTimeout(resolve, 300));
          }
        } else {
          // Messages are too old for bulk delete — must do individually
          for (const [, msg] of toDelete) {
            await msg.delete().catch(() => null);
            totalDeleted++;
            await new Promise((resolve) => setTimeout(resolve, 300));
          }
        }

        // If we received fewer than 100 messages OR all within the batch were in range, keep paginating
        lastMessageId = messages.last()?.id;

        // If the oldest message in this batch is already older than cutoff, stop
        const oldestInBatch = messages.last();
        if (oldestInBatch && oldestInBatch.createdTimestamp < cutoffTime) {
          hasMore = false;
        }
      }

      // Log the moderation action
      const logEntry = new AuditLog({
        type: "MOD_CASE",
        guildId,
        userId: interaction.user.id,
        action: "CHANNEL_CLEAN",
        details: {
          channelId: targetChannel.id,
          period: period.label,
          messagesDeleted: totalDeleted,
          executorTag: interaction.user.tag,
        },
      });
      await logEntry.save().catch(() => {});

      const resultEmbed = new EmbedBuilder()
        .setTitle(`${EMOJIS.CLEAN} Channel Cleaned`)
        .setDescription(
          `Successfully purged **${totalDeleted}** messages from <#${targetChannel.id}> sent within the last **${period.label}**.`
        )
        .addFields(
          { name: "Channel", value: `<#${targetChannel.id}>`, inline: true },
          { name: "Time Period", value: period.label, inline: true },
          { name: "Messages Deleted", value: `${totalDeleted}`, inline: true },
          { name: "Executed By", value: interaction.user.tag, inline: true }
        )
        .setColor(0x10b981)
        .setTimestamp();


      await interaction.editReply({ embeds: [resultEmbed] });

      // Also log to guild's log channel if configured
      const dbGuild = await Guild.findOne({ guildId });
      if (dbGuild?.logsChannelId) {
        const logsChan = await interaction.guild?.channels
          .fetch(dbGuild.logsChannelId)
          .catch(() => null);
        if (logsChan?.isTextBased()) {
          await logsChan.send({ embeds: [resultEmbed] });
        }
      }
    } catch (err) {
      logger.error({ err }, "Failed to execute /clean command");
      await interaction.editReply({
        content: "⚠️ An error occurred while cleaning the channel. Make sure I have **Manage Messages** permission in that channel.",
      });
    }
  },
};

export default cleanCommand;
