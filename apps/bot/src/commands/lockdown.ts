import { ChatInputCommandInteraction, EmbedBuilder, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { AuditLog, Guild } from "@ghost-corp/database";
import { BotCommand } from "../client";
import { EMOJIS } from "../utils/emojis";

export const lockdownCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("lockdown")
    .setDescription("Lock or unlock a channel's send permissions")
    .addStringOption((option) =>
      option
        .setName("action")
        .setDescription("Lock or unlock the channel")
        .setRequired(true)
        .addChoices(
          { name: "Lock Channel", value: "lock" },
          { name: "Unlock Channel", value: "unlock" }
        )
    )
    .addChannelOption((option) =>
      option
        .setName("channel")
        .setDescription("The channel to lockdown (defaults to current)")
        .setRequired(false)
    )
    .addStringOption((option) =>
      option
        .setName("reason")
        .setDescription("Reason for lockdown")
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .setDMPermission(false),

  async execute(interaction: ChatInputCommandInteraction) {
    // Defer immediately — permission overwrite edits and DB save can exceed Discord's 3s reply window
    await interaction.deferReply({ ephemeral: false });

    const action = interaction.options.getString("action", true);
    const targetChannelOption = interaction.options.getChannel("channel");
    const reason = interaction.options.getString("reason") || "No reason specified";
    const guildId = interaction.guildId!;

    const channel = (targetChannelOption || interaction.channel) as any;

    if (!channel || !channel.isTextBased || !channel.isTextBased() || !("permissionOverwrites" in channel)) {
      await interaction.editReply(
        `${EMOJIS.CROSS} Error: The target channel must be a valid text-based guild channel.`
      );
      return;
    }

    const everyoneRole = interaction.guild?.roles.everyone;
    if (!everyoneRole) {
      await interaction.editReply(
        `${EMOJIS.CROSS} Error: Could not retrieve guild @everyone role details.`
      );
      return;
    }

    const isLocking = action === "lock";

    // Edit permissions on target channel
    await channel.permissionOverwrites.edit(everyoneRole.id, {
      SendMessages: isLocking ? false : null, // null resets it to default inherits
    }, { reason });

    // Save case log entry
    const logCase = new AuditLog({
      type: "MOD_CASE",
      guildId,
      userId: interaction.user.id,
      action: isLocking ? "LOCKDOWN_ACTIVE" : "LOCKDOWN_INACTIVE",
      details: {
        reason,
        channelId: channel.id,
        channelName: channel.name,
      },
    });
    await logCase.save();

    const embed = new EmbedBuilder()
      .setTitle(isLocking ? `${EMOJIS.LOCK} Channel Locked` : `${EMOJIS.UNLOCK} Channel Unlocked`)
      .setDescription(
        isLocking
          ? `This channel has been placed under lockdown by **${interaction.user.tag}**.`
          : `This channel has been unlocked.`
      )
      .addFields(
        { name: "Channel", value: `${channel}`, inline: true },
        { name: "Reason", value: reason, inline: true }
      )
      .setColor(isLocking ? 0xe11d48 : 0x16a34a)
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });


    // Send copy to logs channel if configured
    const dbGuild = await Guild.findOne({ guildId });
    if (dbGuild?.logsChannelId && dbGuild.logsChannelId !== channel.id) {
      const logsChan = await interaction.guild?.channels.fetch(dbGuild.logsChannelId).catch(() => null);
      if (logsChan?.isTextBased()) {
        await logsChan.send({ embeds: [embed] });
      }
    }
  },
};

export default lockdownCommand;
