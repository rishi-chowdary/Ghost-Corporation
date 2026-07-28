import { ChatInputCommandInteraction, EmbedBuilder, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { AuditLog, Guild } from "@ghost-corp/database";
import { BotCommand } from "../client";
import { logger } from "@ghost-corp/shared";
import { EMOJIS } from "../utils/emojis";

export const kickCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("kick")
    .setDescription("Kick a member from the server")
    .addUserOption((option) =>
      option
        .setName("target")
        .setDescription("The member to kick")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("reason")
        .setDescription("Reason for the kick")
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .setDMPermission(false),

  async execute(interaction: ChatInputCommandInteraction) {
    // Defer immediately — member fetch, kick, and DB save can exceed Discord's 3s reply window
    await interaction.deferReply({ ephemeral: false });

    const targetUser = interaction.options.getUser("target", true);
    const reason = interaction.options.getString("reason") || "No reason specified";
    const guildId = interaction.guildId!;

    const member = await interaction.guild?.members.fetch(targetUser.id).catch(() => null);

    if (!member) {
      await interaction.editReply(
        `${EMOJIS.CROSS} Error: User is not present in this guild.`
      );
      return;
    }

    if (!member.kickable) {
      await interaction.editReply(
        `${EMOJIS.CROSS} Error: I cannot kick this user. Check my role placement and permissions.`
      );
      return;
    }

    const executorMember = await interaction.guild?.members.fetch(interaction.user.id);
    if (
      member.roles.highest.position >= executorMember!.roles.highest.position &&
      interaction.guild?.ownerId !== interaction.user.id
    ) {
      await interaction.editReply(
        `${EMOJIS.CROSS} Error: You do not have high enough hierarchy standing to kick this user.`
      );
      return;
    }

    // Try sending DM warning before kicking
    try {
      const dmEmbed = new EmbedBuilder()
        .setTitle(`${EMOJIS.KICK} Ejected from Server`)
        .setDescription(`You have been kicked from **${interaction.guild?.name}**.`)
        .addFields({ name: "Reason", value: reason })
        .setColor(0xff4444)
        .setTimestamp();
      await targetUser.send({ embeds: [dmEmbed] });
    } catch {
      logger.warn({ userId: targetUser.id }, "Could not send kick DM notice");
    }

    // Perform Kick
    await member.kick(reason);

    // Write moderation log case
    const logCase = new AuditLog({
      type: "MOD_CASE",
      guildId,
      userId: targetUser.id,
      action: "KICK",
      details: {
        reason,
        kickedBy: interaction.user.id,
        executorTag: interaction.user.tag,
      },
    });
    await logCase.save();

    const embed = new EmbedBuilder()
      .setTitle(`${EMOJIS.SHIELD} Member Kicked`)
      .setDescription(`Successfully ejected ${targetUser.tag} from the server.`)
      .addFields(
        { name: "Target ID", value: `\`${targetUser.id}\``, inline: true },
        { name: "Moderator", value: interaction.user.tag, inline: true },
        { name: "Reason", value: reason }
      )
      .setColor(0xff3344)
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

export default kickCommand;
