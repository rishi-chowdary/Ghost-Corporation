import { ChatInputCommandInteraction, EmbedBuilder, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { AuditLog, Guild } from "@ghost-corp/database";
import { BotCommand } from "../client";
import { logger } from "@ghost-corp/shared";
import { EMOJIS } from "../utils/emojis";


export const warnCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("warn")
    .setDescription("Warn a guild member for a rule infraction")
    .addUserOption((option) =>
      option
        .setName("target")
        .setDescription("The member to warn")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("reason")
        .setDescription("The reason for warning")
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .setDMPermission(false),

  async execute(interaction: ChatInputCommandInteraction) {
    // Defer immediately — member fetch, DB save, and DM can exceed Discord's 3s reply window
    await interaction.deferReply({ ephemeral: false });

    const targetUser = interaction.options.getUser("target", true);
    const reason = interaction.options.getString("reason") || "No reason specified";
    const guildId = interaction.guildId!;

    const member = await interaction.guild?.members.fetch(targetUser.id).catch(() => null);

    if (!member) {
      await interaction.editReply(
        "Error: The specified user is not in this server."
      );
      return;
    }

    // Role hierarchy validation check
    const executorMember = await interaction.guild?.members.fetch(interaction.user.id);
    if (
      member.roles.highest.position >= executorMember!.roles.highest.position &&
      interaction.guild?.ownerId !== interaction.user.id
    ) {
      await interaction.editReply(
        "Error: You cannot warn a member with equal or higher role standing."
      );
      return;
    }

    // Create Audit Log Case entry
    const newLog = new AuditLog({
      type: "MOD_CASE",
      guildId,
      userId: targetUser.id,
      action: "WARN",
      details: {
        reason,
        warnedBy: interaction.user.id,
        executorTag: interaction.user.tag,
      },
    });
    await newLog.save();

    // Query historical infractions to calculate total warnings count
    const warningCount = await AuditLog.countDocuments({
      type: "MOD_CASE",
      guildId,
      userId: targetUser.id,
      action: "WARN",
    });

    // Notify user in DM
    try {
      const dmEmbed = new EmbedBuilder()
        .setTitle(`${EMOJIS.WARN} Warning Notification`)
        .setDescription(`You have been warned in **${interaction.guild?.name}**.`)
        .addFields(
          { name: "Reason", value: reason },
          { name: "Total Warnings", value: warningCount.toString() }
        )
        .setColor(0xffcc00)
        .setTimestamp();
      await targetUser.send({ embeds: [dmEmbed] });
    } catch {
      logger.warn({ userId: targetUser.id }, "Could not send warning DM to user");
    }

    // Send public/logs channel confirmation
    const confirmEmbed = new EmbedBuilder()
      .setTitle(`${EMOJIS.SHIELD} Member Warned`)
      .setDescription(`Successfully warned ${targetUser} (infraction #${warningCount})`)
      .addFields(
        { name: "User", value: `${targetUser.tag} (\`${targetUser.id}\`)`, inline: true },
        { name: "Moderator", value: `${interaction.user.tag}`, inline: true },
        { name: "Reason", value: reason }
      )
      .setColor(0xffaa00)
      .setTimestamp();

    await interaction.editReply({ embeds: [confirmEmbed] });


    // Send copy to logs channel if configured
    const dbGuild = await Guild.findOne({ guildId });
    if (dbGuild?.logsChannelId) {
      const logsChan = await interaction.guild?.channels.fetch(dbGuild.logsChannelId).catch(() => null);
      if (logsChan?.isTextBased()) {
        await logsChan.send({ embeds: [confirmEmbed] });
      }
    }
  },
};

export default warnCommand;
