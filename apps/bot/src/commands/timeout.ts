import { ChatInputCommandInteraction, EmbedBuilder, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { AuditLog, Guild } from "@ghost-corp/database";
import { BotCommand } from "../client";
import { logger } from "@ghost-corp/shared";
import { EMOJIS } from "../utils/emojis";

export const timeoutCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("timeout")
    .setDescription("Timeout (mute) or untimeout a member in the server")
    .addUserOption((option) =>
      option
        .setName("target")
        .setDescription("The member to moderate")
        .setRequired(true)
    )
    .addIntegerOption((option) =>
      option
        .setName("duration")
        .setDescription("Duration of the timeout (0 to remove)")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("unit")
        .setDescription("Unit of time")
        .setRequired(true)
        .addChoices(
          { name: "Minutes", value: "m" },
          { name: "Hours", value: "h" },
          { name: "Days", value: "d" }
        )
    )
    .addStringOption((option) =>
      option
        .setName("reason")
        .setDescription("Reason for the timeout")
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .setDMPermission(false),

  async execute(interaction: ChatInputCommandInteraction) {
    // Defer immediately — member fetches, timeout, DB save, and DM can exceed Discord's 3s reply window
    await interaction.deferReply({ ephemeral: false });

    const targetUser = interaction.options.getUser("target", true);
    const duration = interaction.options.getInteger("duration", true);
    const unit = interaction.options.getString("unit", true);
    const reason = interaction.options.getString("reason") || "No reason specified";
    const guildId = interaction.guildId!;

    const member = await interaction.guild?.members.fetch(targetUser.id).catch(() => null);

    if (!member) {
      await interaction.editReply(
        `${EMOJIS.CROSS} Error: User is not present in this server.`
      );
      return;
    }

    if (!member.moderatable) {
      await interaction.editReply(
        `${EMOJIS.CROSS} Error: I cannot moderate this user. Check my role hierarchy placement.`
      );
      return;
    }

    const executorMember = await interaction.guild?.members.fetch(interaction.user.id);
    if (
      member.roles.highest.position >= executorMember!.roles.highest.position &&
      interaction.guild?.ownerId !== interaction.user.id
    ) {
      await interaction.editReply(
        `${EMOJIS.CROSS} Error: You do not have high enough hierarchy standing to moderate this user.`
      );
      return;
    }

    let timeoutMs = 0;
    if (duration > 0) {
      if (unit === "m") timeoutMs = duration * 60 * 1000;
      else if (unit === "h") timeoutMs = duration * 60 * 60 * 1000;
      else if (unit === "d") timeoutMs = duration * 24 * 60 * 60 * 1000;

      // Discord limits timeouts to 28 days
      const maxMs = 28 * 24 * 60 * 60 * 1000;
      if (timeoutMs > maxMs) {
        await interaction.editReply(
          `${EMOJIS.CROSS} Error: Timeouts cannot exceed 28 days.`
        );
        return;
      }
    }

    const isRemoving = duration === 0;

    // Apply Timeout
    await member.timeout(isRemoving ? null : timeoutMs, reason);

    // Save case log entry
    const logCase = new AuditLog({
      type: "MOD_CASE",
      guildId,
      userId: targetUser.id,
      action: isRemoving ? "UNTIMEOUT" : "TIMEOUT",
      details: {
        reason,
        moderatedBy: interaction.user.id,
        executorTag: interaction.user.tag,
        durationMinutes: isRemoving ? 0 : timeoutMs / 60 / 1000,
      },
    });
    await logCase.save();

    // Alert target in DM
    try {
      const dmEmbed = new EmbedBuilder()
        .setTitle(isRemoving ? `${EMOJIS.UNLOCK} Timeout Lifted` : `${EMOJIS.TIMEOUT} Isolated (Timeout)`)
        .setDescription(
          isRemoving
            ? `Your timeout has been removed in **${interaction.guild?.name}**.`
            : `You have been isolated in **${interaction.guild?.name}**.`
        )
        .addFields(
          { name: "Reason", value: reason },
          { name: "Duration", value: isRemoving ? "N/A" : `${duration} ${unit === "m" ? "Minutes" : unit === "h" ? "Hours" : "Days"}` }
        )
        .setColor(isRemoving ? 0x00cc44 : 0xff8800)
        .setTimestamp();
      await targetUser.send({ embeds: [dmEmbed] });
    } catch {
      logger.warn({ userId: targetUser.id }, "Could not send timeout DM notice");
    }

    const embed = new EmbedBuilder()
      .setTitle(isRemoving ? `${EMOJIS.UNLOCK} Timeout Lifted` : `${EMOJIS.TIMEOUT} Member Timeout Applied`)
      .setDescription(
        isRemoving
          ? `Successfully removed timeout for ${targetUser.tag}.`
          : `Successfully isolated ${targetUser.tag}.`
      )
      .addFields(
        { name: "Target ID", value: `\`${targetUser.id}\``, inline: true },
        { name: "Moderator", value: interaction.user.tag, inline: true },
        { name: "Reason", value: reason }
      )
      .setColor(isRemoving ? 0x22c55e : 0xf97316)
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });


    // Send copy to logs channel if configured
    const dbGuild = await Guild.findOne({ guildId });
    if (dbGuild?.logsChannelId) {
      const logsChan = await interaction.guild?.channels.fetch(dbGuild.logsChannelId).catch(() => null);
      if (logsChan?.isTextBased()) {
        await logsChan.send({ embeds: [embed] });
      }
    }
  },
};

export default timeoutCommand;
