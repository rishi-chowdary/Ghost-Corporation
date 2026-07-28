import {
  ChatInputCommandInteraction,
  EmbedBuilder,
  PermissionFlagsBits,
  SlashCommandBuilder,
  ChannelType,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  TextChannel,
} from "discord.js";
import { Guild } from "@ghost-corp/database";
import { BotCommand } from "../client";
import { EMOJIS } from "../utils/emojis";

export const verificationCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("setup-verification")
    .setDescription("Deploys the verification panel button in a channel")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false)
    .addChannelOption((option) =>
      option
        .setName("channel")
        .setDescription("The channel to deploy the verification panel in")
        .setRequired(true)
        .addChannelTypes(ChannelType.GuildText)
    )
    .addStringOption((option) =>
      option
        .setName("title")
        .setDescription("Custom title for the verification panel embed")
        .setRequired(false)
    )
    .addStringOption((option) =>
      option
        .setName("description")
        .setDescription("Custom description text for the panel")
        .setRequired(false)
    )
    .addStringOption((option) =>
      option
        .setName("button_label")
        .setDescription("Label for the verification button (default: Verify)")
        .setRequired(false)
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    const guildId = interaction.guildId!;
    const targetChannel = interaction.options.getChannel("channel", true) as TextChannel;
    const customTitle = interaction.options.getString("title");
    const customDesc = interaction.options.getString("description");
    const customButtonLabel = interaction.options.getString("button_label");

    await interaction.deferReply({ ephemeral: true });

    // Fetch Guild configuration
    let dbGuild = await Guild.findOne({ guildId });
    if (!dbGuild) {
      dbGuild = new Guild({ guildId });
    }

    const config = dbGuild.verificationConfig || {
      enabled: false,
      channelId: "",
      roleId: "",
      title: "Server Verification Required",
      description: "Click the button below to verify your account and gain access to the server.",
      buttonLabel: "Verify",
    };

    const title = customTitle || config.title || "Server Verification Required";
    const description = customDesc || config.description || "Click the button below to verify your account and gain access to the server.";
    const buttonLabel = customButtonLabel || config.buttonLabel || "Verify";

    // Create the embed with animated emoji header
    const embed = new EmbedBuilder()
      .setTitle(`${EMOJIS.VERIFIED} ${title}`)
      .setDescription(description)
      .setColor(0x3b82f6) // Nice blue color matching dashboard mock
      .setTimestamp();

    // Create verification button
    const verifyButton = new ButtonBuilder()
      .setCustomId("verify_user")
      .setLabel(buttonLabel)
      .setStyle(ButtonStyle.Success);

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(verifyButton);

    try {
      if (targetChannel.type === ChannelType.GuildText) {
        await targetChannel.send({
          embeds: [embed],
          components: [row],
        });

        // Save new settings back to DB
        dbGuild.verificationConfig = {
          enabled: true,
          channelId: targetChannel.id,
          roleId: config.roleId || "",
          title,
          description,
          buttonLabel,
        };
        await dbGuild.save();

        await interaction.editReply(
          `${EMOJIS.SUCCESS} **Verification Panel successfully deployed** in <#${targetChannel.id}>!\n\n` +
          `*Note: Ensure you have configured the Verified Role in the web dashboard so that users receive the correct role upon clicking the button.*`
        );
      } else {
        await interaction.editReply(`${EMOJIS.WARNING} The selected channel must be a guild text channel.`);
      }
    } catch (err: any) {
      await interaction.editReply(
        `${EMOJIS.CROSS} **Failed to send verification panel**: \`${err?.message || err}\`\n` +
        `Ensure that the bot has view/send permissions in <#${targetChannel.id}>.`
      );
    }
  },
};

export default verificationCommand;

