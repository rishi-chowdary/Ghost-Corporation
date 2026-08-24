import { Interaction, GuildMember, ChannelType, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import { logger } from "@ghost-corp/shared";
import { Guild } from "@ghost-corp/database";
import { GhostClient } from "../client";

/**
 * Handles clicks on the rules verification gateway button.
 */
async function handleVerificationButton(interaction: any): Promise<void> {
  const guildId = interaction.guildId;
  if (!guildId) return;

  try {
    await interaction.deferReply({ ephemeral: true });

    // Fetch Guild verification configuration
    const dbGuild = await Guild.findOne({ guildId });
    const config = dbGuild?.verificationConfig;

    if (!config || !config.enabled || !config.roleId) {
      await interaction.editReply(
        "⚠️ **Verification is currently not active or fully configured.**\n" +
        "Please ask a server administrator to complete the settings in the web dashboard."
      );
      return;
    }

    const member = interaction.member as GuildMember;
    if (!member) {
      await interaction.editReply("❌ Failed to resolve your server member details.");
      return;
    }

    // Check if user already has the role
    if (member.roles.cache.has(config.roleId)) {
      await interaction.editReply("ℹ️ **You are already verified!**");
      return;
    }

    // Attempt to add the verified role
    await member.roles.add(config.roleId);

    // If an unverified role is configured, remove it
    if (config.unverifiedRoleId && member.roles.cache.has(config.unverifiedRoleId)) {
      await member.roles.remove(config.unverifiedRoleId).catch(() => {});
    }

    await interaction.editReply(
      `✅ **Verification Successful!**\n` +
      `You have been granted access to the server.`
    );
  } catch (error: any) {
    logger.error(
      { error, userId: interaction.user.id, guildId },
      "Error processing member verification button click"
    );

    try {
      if (interaction.deferred || interaction.replied) {
        if (error.code === 50013) {
          await interaction.editReply(
            "❌ **Missing Permissions**: The bot was unable to assign the verified role.\n" +
            "Server administrators must move the **GHOST CORPORATION** bot role *above* the target verified role in the Discord server settings."
          ).catch(() => {});
        } else {
          await interaction.editReply(
            "❌ An unexpected error occurred during verification. Please try again later or contact an administrator."
          ).catch(() => {});
        }
      } else {
        if (error.code === 50013) {
          await interaction.reply({
            content: "❌ **Missing Permissions**: The bot was unable to assign the verified role.\nServer administrators must move the **GHOST CORPORATION** bot role *above* the target verified role in the Discord server settings.",
            ephemeral: true
          }).catch(() => {});
        } else {
          await interaction.reply({
            content: "❌ An unexpected error occurred during verification. Please try again later or contact an administrator.",
            ephemeral: true
          }).catch(() => {});
        }
      }
    } catch (replyError) {
      logger.error({ replyError }, "Failed to send error message to user");
    }
  }
}

/**
 * Handles clicks on the "Create Ticket" button.
 */
async function handleTicketButton(interaction: any): Promise<void> {
  const guildId = interaction.guildId;
  const guild = interaction.guild;
  if (!guildId || !guild) return;

  try {
    await interaction.deferReply({ ephemeral: true });

    const dbGuild = await Guild.findOne({ guildId });
    
    // Parse customId format: create_ticket_[panelId]_[categoryId]
    const parts = interaction.customId.split("_");
    let panelId: string | undefined;
    let categoryId: string | undefined;

    if (parts.length >= 4) {
      panelId = parts[2];
      categoryId = parts.slice(3).join("_");
    } else if (parts.length === 3) {
      categoryId = parts[2];
    }

    let config: any = undefined;
    if (panelId) {
      config = dbGuild?.ticketPanels?.find((p: any) => p.panelId === panelId);
    }
    // Fallback to global config for legacy buttons
    if (!config) {
      config = dbGuild?.ticketConfig;
    }

    // We check either if global ticket system is enabled (legacy), or if the panel is found (new system)
    const isLegacyConfig = config === dbGuild?.ticketConfig;
    const isSystemActive = isLegacyConfig ? config?.enabled : !!config;

    if (!isSystemActive || !config.ticketTargetChannelId) {
      await interaction.editReply(
        "⚠️ **The ticket system is currently not active or fully configured.**\n" +
        "Please ask a server administrator to complete the settings in the web dashboard."
      );
      return;
    }

    const member = interaction.member as GuildMember;
    if (!member) {
      await interaction.editReply("❌ Failed to resolve your server member details.");
      return;
    }

    // Fetch the target log/thread channel
    const targetChannel = await guild.channels.fetch(config.ticketTargetChannelId);
    if (!targetChannel || targetChannel.type !== ChannelType.GuildText) {
      await interaction.editReply("❌ The configured ticket channel is invalid or not a text channel.");
      return;
    }

    // Ensure the user has permission to view the parent channel so Discord allows them to be added to the thread
    await targetChannel.permissionOverwrites.edit(interaction.user.id, {
      ViewChannel: true,
      SendMessagesInThreads: true
    });

    // Ensure the manager role has permission to manage and view the ticket thread
    if (config.managerRoleId) {
      await targetChannel.permissionOverwrites.edit(config.managerRoleId, {
        ViewChannel: true,
        SendMessagesInThreads: true,
        ManageThreads: true
      });
    }


    // Extract category if available
    let categoryName = "Ticket";
    let embedTitle = "🎫 Support Ticket Created";
    if (categoryId && categoryId !== "default" && config.categories && config.categories.length > 0) {
      const cat = config.categories.find((c: any) => c.id === categoryId);
      if (cat) {
        categoryName = cat.name;
        embedTitle = `🎫 ${cat.name} Ticket Created`;
      }
    }

    // Create a private thread for the ticket
    const ticketThreadName = `${categoryName}: ${interaction.user.username} (${interaction.user.id})`;
    const ticketThread = await targetChannel.threads.create({
      name: ticketThreadName,
      autoArchiveDuration: 10080, // 1 week
      type: ChannelType.PrivateThread,
      invitable: false,
      reason: `Ticket created by ${interaction.user.tag}`
    });

    // Add the user to the private thread
    await ticketThread.members.add(interaction.user.id);

    // Send a welcome message in the new private thread
    const defaultWelcome = `Welcome, <@${interaction.user.id}>! Please describe your issue or inquiry, and a staff member will assist you shortly.`;
    const threadWelcomeText = config.welcomeMessage
      ? config.welcomeMessage
          .replace(/{user}/g, `<@${interaction.user.id}>`)
          .replace(/{username}/g, interaction.user.username)
      : defaultWelcome;

    const welcomeEmbed = new EmbedBuilder()
      .setTitle(embedTitle)
      .setDescription(threadWelcomeText)
      .setColor(config.color ? parseInt(String(config.color).replace(/^#/, ""), 16) : 0x10b981)
      .setTimestamp();
      
    const closeLabelText = config.closeBtnLabel || "Close Ticket";
    const closeButton = new ButtonBuilder()
      .setCustomId(`close_ticket_${panelId || "default"}`)
      .setLabel(closeLabelText)
      .setStyle(ButtonStyle.Danger)
      .setEmoji("🔒");

    const actionRow = new ActionRowBuilder<ButtonBuilder>().addComponents(closeButton);

    // Construct message content including configured mentions
    // mentions field can be: a role ID (snowflake), @everyone, or @here
    let mentionStr = "";
    if (config.mentions) {
      const raw = String(config.mentions).trim();
      if (raw === "@everyone" || raw === "@here") {
        mentionStr = raw;
      } else {
        // Treat as role ID → format as role mention
        mentionStr = `<@&${raw}>`;
      }
    }

    const messageContent = mentionStr
      ? `<@${interaction.user.id}> ${mentionStr}`
      : `<@${interaction.user.id}>`;

    await ticketThread.send({
      content: messageContent,
      embeds: [welcomeEmbed],
      components: [actionRow]
    });

    // Reply to the user ephemerally
    await interaction.editReply(
      `✅ **Ticket Created!**\n` +
      `Your private support ticket has been created here: <#${ticketThread.id}>`
    );

  } catch (error: any) {
    logger.error(
      { error, userId: interaction.user.id, guildId },
      "Error processing create ticket button click"
    );
    try {
      if (interaction.deferred || interaction.replied) {
        await interaction.editReply(
          "❌ An unexpected error occurred while creating your ticket. Please try again later or contact an administrator."
        ).catch(() => {});
      } else {
        await interaction.reply({
          content: "❌ An unexpected error occurred while creating your ticket. Please try again later or contact an administrator.",
          ephemeral: true
        }).catch(() => {});
      }
    } catch (replyError) {
      logger.error({ replyError }, "Failed to send error message to user");
    }
  }
}

/**
 * Handles clicks on the "Close Ticket" button.
 */
async function handleCloseTicketButton(interaction: any): Promise<void> {
  try {
    if (!interaction.channel?.isThread()) {
      await interaction.reply({ content: "❌ This button can only be used in ticket threads.", ephemeral: true });
      return;
    }
    
    const isCreator = interaction.channel.name.includes(`(${interaction.user.id})`);
    
    let isWhitelisted = false;
    let isManager = false;
    if (interaction.guildId) {
      const dbGuild = await Guild.findOne({ guildId: interaction.guildId }).lean();
      const commandWhitelist: string[] = (dbGuild as any)?.commandWhitelistedUsers ?? [];
      isWhitelisted = commandWhitelist.includes(interaction.user.id);
      
      const parts = interaction.customId.split("_");
      const panelId = parts.length >= 3 ? parts[2] : undefined;
      
      let config = undefined;
      if (panelId && panelId !== "default") {
        config = (dbGuild as any)?.ticketPanels?.find((p: any) => p.panelId === panelId);
      }
      if (!config) {
        config = (dbGuild as any)?.ticketConfig;
      }

      const managerRoleId = config?.managerRoleId;
      if (managerRoleId) {
        const member = interaction.member as GuildMember;
        isManager = member?.roles?.cache?.has(managerRoleId);
      }
    }
    
    if (!isCreator && !isWhitelisted && !isManager) {
      await interaction.reply({ content: "🚫 **Access Denied** — Only the ticket creator or authorized staff can close this ticket.", ephemeral: true });
      return;
    }

    await interaction.reply({ content: `🔒 Ticket is being closed by <@${interaction.user.id}>...` });
    
    // Lock and archive the thread
    await interaction.channel.setLocked(true, `Closed by ${interaction.user.tag}`);
    await interaction.channel.setArchived(true, `Closed by ${interaction.user.tag}`);
  } catch (error: any) {
    logger.error({ error }, "Error processing close ticket button click");
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({ content: "❌ Failed to close the ticket.", ephemeral: true });
    }
  }
}

export async function handleInteraction(interaction: Interaction) {
  // Handle button interactions
  if (interaction.isButton()) {
    if (interaction.customId === "verify_user") {
      await handleVerificationButton(interaction).catch((err) => {
        logger.error({ err }, "Failed handling verification button click");
      });
    } else if (interaction.customId.startsWith("create_ticket_")) {
      await handleTicketButton(interaction).catch((err) => {
        logger.error({ err }, "Failed handling ticket button click");
      });
    } else if (interaction.customId.startsWith("close_ticket")) {
      await handleCloseTicketButton(interaction).catch((err) => {
        logger.error({ err }, "Failed handling close ticket button click");
      });
    }
    return;
  }

  // Only process chat input (slash) commands
  if (!interaction.isChatInputCommand()) return;

  const client = interaction.client as GhostClient;
  const command = client.commands.get(interaction.commandName);

  if (!command) {
    logger.warn(
      { commandName: interaction.commandName },
      "Received an unregistered slash command interaction"
    );
    return;
  }

  try {
    logger.info(
      {
        commandName: interaction.commandName,
        userId: interaction.user.id,
        guildId: interaction.guildId,
      },
      `Executing command /${interaction.commandName}`
    );

    // ── Command Access Whitelist ──────────────────────────────────────────
    // If the guild has a command whitelist configured, only those users may
    // run slash commands. When the list is empty, everyone can use commands.
    if (interaction.guildId) {
      const dbGuild = await Guild.findOne({ guildId: interaction.guildId }).lean();
      const commandWhitelist: string[] = (dbGuild as any)?.commandWhitelistedUsers ?? [];
      if (commandWhitelist.length > 0 && !commandWhitelist.includes(interaction.user.id)) {
        const msg =
          "🚫 **Access Denied** — You are not authorised to use bot commands in this server.\n" +
          "Contact a server administrator to request access.";
        if (interaction.replied || interaction.deferred) {
          await interaction.followUp({ content: msg, ephemeral: true });
        } else {
          await interaction.reply({ content: msg, ephemeral: true });
        }
        return;
      }
    }
    // ─────────────────────────────────────────────────────────────────────

    await command.execute(interaction);
  } catch (error) {
    logger.error(
      { error, commandName: interaction.commandName },
      `Error executing command /${interaction.commandName}`
    );

    const errorMessage =
      "There was a system error while executing this command.";
    try {
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({ content: errorMessage, ephemeral: true }).catch(() => {});
      } else {
        await interaction.reply({ content: errorMessage, ephemeral: true }).catch(() => {});
      }
    } catch (fallbackError) {
      logger.error({ fallbackError }, "Failed to send error fallback message");
    }
  }
}

export default handleInteraction;
