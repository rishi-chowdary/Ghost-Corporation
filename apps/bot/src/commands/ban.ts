import { ChatInputCommandInteraction, EmbedBuilder, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { AuditLog, Guild } from "@ghost-corp/database";
import { BotCommand } from "../client";
import { logger } from "@ghost-corp/shared";
import { EMOJIS } from "../utils/emojis";

export const banCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("ban")
    .setDescription("Ban a user from the server")
    .addUserOption((option) =>
      option
        .setName("target")
        .setDescription("The user to ban")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("reason")
        .setDescription("Reason for the ban")
        .setRequired(false)
    )
    .addIntegerOption((option) =>
      option
        .setName("delete-messages")
        .setDescription("Delete message history (days)")
        .setRequired(false)
        .addChoices(
          { name: "Don't Delete Any", value: 0 },
          { name: "Previous 24 Hours", value: 1 },
          { name: "Previous 7 Days", value: 7 }
        )
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .setDMPermission(false),

  async execute(interaction: ChatInputCommandInteraction) {
    // Defer immediately — DB queries, DM sends, and ban can exceed Discord's 3s reply window
    await interaction.deferReply({ ephemeral: false });

    const targetUser = interaction.options.getUser("target", true);
    const reason = interaction.options.getString("reason") || "No reason specified";
    const deleteDays = interaction.options.getInteger("delete-messages") || 0;
    const guildId = interaction.guildId!;

    const member = await interaction.guild?.members.fetch(targetUser.id).catch(() => null);

    if (member) {
      if (!member.bannable) {
        await interaction.editReply(
          `${EMOJIS.CROSS} Error: I cannot ban this user. Check my highest role position.`
        );
        return;
      }

      const executorMember = await interaction.guild?.members.fetch(interaction.user.id);
      if (
        member.roles.highest.position >= executorMember!.roles.highest.position &&
        interaction.guild?.ownerId !== interaction.user.id
      ) {
        await interaction.editReply(
          `${EMOJIS.CROSS} Error: You do not have high enough hierarchy standing to ban this user.`
        );
        return;
      }

      // Warn user via DM
      try {
        const dmEmbed = new EmbedBuilder()
          .setTitle(`${EMOJIS.BAN} Banned from Server`)
          .setDescription(`You have been banned from **${interaction.guild?.name}**.`)
          .addFields({ name: "Reason", value: reason })
          .setColor(0xcc0000)
          .setTimestamp();
        await targetUser.send({ embeds: [dmEmbed] });
      } catch {
        logger.warn({ userId: targetUser.id }, "Could not send ban DM notice");
      }
    }

    // Perform Ban
    await interaction.guild?.members.ban(targetUser.id, {
      reason,
      deleteMessageSeconds: deleteDays * 24 * 60 * 60,
    });

    // Write moderation log case
    const logCase = new AuditLog({
      type: "MOD_CASE",
      guildId,
      userId: targetUser.id,
      action: "BAN",
      details: {
        reason,
        bannedBy: interaction.user.id,
        executorTag: interaction.user.tag,
        deletedDaysHistory: deleteDays,
      },
    });
    await logCase.save();

    const embed = new EmbedBuilder()
      .setTitle(`${EMOJIS.BAN} Member Banned`)
      .setDescription(`Successfully banned ${targetUser.tag} from the server.`)
      .addFields(
        { name: "Target ID", value: `\`${targetUser.id}\``, inline: true },
        { name: "Moderator", value: interaction.user.tag, inline: true },
        { name: "Reason", value: reason }
      )
      .setColor(0xee1111)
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

export default banCommand;
