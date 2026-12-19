import {
  Interaction,
  GuildMember,
  ChannelType,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  AttachmentBuilder,
} from "discord.js";
import { logger } from "@ghost-corp/shared";
import { Guild } from "@ghost-corp/database";
import { GhostClient } from "../client";
import { playGuildPlaylistByIndex } from "../commands/playlistplay";
import {
  buildMusicControlRow,
  cleanupGuildMusic,
  getQueueSnapshot,
  shuffleQueue,
  skipTrack,
  togglePause,
} from "../services/musicService";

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
 * Handles ticket creation from either a panel button click or a product dropdown selection.
 */
async function createTicketInteraction(interaction: any, panelId?: string, categoryId?: string, menuId?: string): Promise<void> {
  const guildId = interaction.guildId;
  const guild = interaction.guild;
  if (!guildId || !guild) return;

  try {
    await interaction.deferReply({ ephemeral: true });

    const dbGuild = await Guild.findOne({ guildId });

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

    // Fetch the allocated ticket category
    const targetCategory = await guild.channels.fetch(config.ticketTargetChannelId);
    if (!targetCategory || targetCategory.type !== ChannelType.GuildCategory) {
      await interaction.editReply("❌ The configured ticket target is invalid or not a category. Please ask an administrator to select a Category in the dashboard.");
      return;
    }

    // Extract category/product if available (check dropdownMenus first, then legacy categories)
    let categoryName = "Ticket";
    let embedTitle = "🎫 Support Ticket Created";
    if (categoryId && categoryId !== "default") {
      let matched: any = undefined;
      if (config.dropdownMenus && config.dropdownMenus.length > 0) {
        if (menuId) {
          const targetMenu = config.dropdownMenus.find((m: any) => m.id === menuId);
          matched = targetMenu?.options?.find((o: any) => o.id === categoryId);
        }
        if (!matched) {
          for (const m of config.dropdownMenus) {
            matched = m.options?.find((o: any) => o.id === categoryId);
            if (matched) break;
          }
        }
      }
      if (!matched && config.categories && config.categories.length > 0) {
        matched = config.categories.find((c: any) => c.id === categoryId);
      }
      if (matched) {
        categoryName = matched.name;
        embedTitle = `🎫 ${matched.name} Ticket Created`;
      }
    }

    // Build a sanitized channel name for the private ticket channel
    const safeCategory = categoryName.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "") || "ticket";
    const safeUsername = interaction.user.username.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "") || "user";
    const ticketChannelName = `${safeCategory}-${safeUsername}`.slice(0, 95);

    // Restrict visibility: deny @everyone, allow only ticket creator, bot, and optional manager role
    const permissionOverwrites: any[] = [
      {
        id: guild.id,
        deny: [PermissionFlagsBits.ViewChannel],
      },
      {
        id: interaction.user.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
          PermissionFlagsBits.AttachFiles,
          PermissionFlagsBits.EmbedLinks,
        ],
      },
      {
        id: interaction.client.user.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
          PermissionFlagsBits.ManageChannels,
          PermissionFlagsBits.ManageMessages,
        ],
      },
    ];

    if (config.managerRoleId) {
      permissionOverwrites.push({
        id: config.managerRoleId,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
          PermissionFlagsBits.ManageMessages,
          PermissionFlagsBits.ManageChannels,
        ],
      });
    }

    // Create a private text channel inside the allocated category
    const ticketChannel = await guild.channels.create({
      name: ticketChannelName,
      type: ChannelType.GuildText,
      parent: targetCategory.id,
      topic: `Ticket Owner: ${interaction.user.tag} (${interaction.user.id}) | Category: ${categoryName}`,
      permissionOverwrites,
      reason: `Ticket created by ${interaction.user.tag}`,
    });

    // Send a welcome message in the new private ticket channel
    const defaultWelcome = `Welcome, <@${interaction.user.id}>! Please describe your issue or inquiry, and a staff member will assist you shortly.`;
    const channelWelcomeText = config.welcomeMessage
      ? config.welcomeMessage
          .replace(/{user}/g, `<@${interaction.user.id}>`)
          .replace(/{username}/g, interaction.user.username)
      : defaultWelcome;

    const welcomeEmbed = new EmbedBuilder()
      .setTitle(embedTitle)
      .setDescription(channelWelcomeText)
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

    await ticketChannel.send({
      content: messageContent,
      embeds: [welcomeEmbed],
      components: [actionRow]
    });

    // Collect all ticket channels in this category that the user has permission to view (added 1 by 1)
    const allGuildChannels = await guild.channels.fetch();
    const visibleTicketChannels = (Array.from(allGuildChannels.values()) as any[])
      .filter(
        (ch: any) =>
          !!ch &&
          ch.type === ChannelType.GuildText &&
          ch.parentId === targetCategory.id &&
          !!ch.permissionsFor(member)?.has(PermissionFlagsBits.ViewChannel)
      )
      .sort((a: any, b: any) => (a.createdTimestamp ?? 0) - (b.createdTimestamp ?? 0))
      .slice(-25);

    const replyComponents: any[] = [];

    const jumpButton = new ButtonBuilder()
      .setLabel(`Go to #${ticketChannel.name}`.slice(0, 80))
      .setStyle(ButtonStyle.Link)
      .setURL(`https://discord.com/channels/${guildId}/${ticketChannel.id}`)
      .setEmoji("🔗");
    replyComponents.push(new ActionRowBuilder<ButtonBuilder>().addComponents(jumpButton));

    if (visibleTicketChannels.length > 0) {
      const selectMenu = new StringSelectMenuBuilder()
        .setCustomId("ticket_channel_select")
        .setPlaceholder("📂 Select a ticket channel to jump to...")
        .addOptions(
          visibleTicketChannels.map((ch, idx) =>
            new StringSelectMenuOptionBuilder()
              .setLabel(`${idx + 1}. #${ch.name}`.slice(0, 100))
              .setValue(ch.id)
              .setDescription(`Click to go to #${ch.name}`.slice(0, 100))
              .setEmoji("🎫")
          )
        );
      replyComponents.push(new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(selectMenu));
    }

    // Reply to the user ephemerally
    await interaction.editReply({
      content:
        `✅ **Ticket Created!**\n` +
        `Your private support ticket has been created here: <#${ticketChannel.id}>\n\n` +
        `Use the dropdown below to view and jump to your ticket channels:`,
      components: replyComponents,
    });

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
 * Handles clicks on the "Create Ticket" button.
 */
async function handleTicketButton(interaction: any): Promise<void> {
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

  await createTicketInteraction(interaction, panelId, categoryId);
}

/**
 * Handles selection of a product/category from a ticket panel dropdown menu.
 */
async function handleTicketProductSelect(interaction: any): Promise<void> {
  const rest = interaction.customId.slice("create_ticket_select_".length);
  const underscoreIdx = rest.indexOf("_");
  const panelId = underscoreIdx !== -1 ? rest.slice(0, underscoreIdx) : rest;
  const menuId = underscoreIdx !== -1 ? rest.slice(underscoreIdx + 1) : undefined;
  const categoryId = interaction.values?.[0] || "default";
  await createTicketInteraction(interaction, panelId, categoryId, menuId);
}

/**
 * Handles clicks on the "Close Ticket" button.
 */
async function handleCloseTicketButton(interaction: any): Promise<void> {
  try {
    const isThread = interaction.channel?.isThread();
    const isTicketTextChannel =
      interaction.channel?.type === ChannelType.GuildText &&
      typeof interaction.channel.topic === "string" &&
      interaction.channel.topic.includes("Ticket Owner:");

    if (!isThread && !isTicketTextChannel) {
      await interaction.reply({ content: "❌ This button can only be used in ticket channels or threads.", ephemeral: true });
      return;
    }

    const creatorMatch = interaction.channel.topic?.match(/\((\d+)\)/);
    const creatorId = creatorMatch ? creatorMatch[1] : null;
    const isCreator = isThread
      ? interaction.channel.name.includes(`(${interaction.user.id})`)
      : creatorId === interaction.user.id;
    
    let isWhitelisted = false;
    let isManager = false;
    let panelConfig: any = undefined;
    if (interaction.guildId) {
      const dbGuild = await Guild.findOne({ guildId: interaction.guildId }).lean();
      const commandWhitelist: string[] = (dbGuild as any)?.commandWhitelistedUsers ?? [];
      isWhitelisted = commandWhitelist.includes(interaction.user.id);
      
      const parts = interaction.customId.split("_");
      const panelId = parts.length >= 3 ? parts[2] : undefined;
      
      if (panelId && panelId !== "default") {
        panelConfig = (dbGuild as any)?.ticketPanels?.find((p: any) => p.panelId === panelId);
      }
      if (!panelConfig) {
        panelConfig = (dbGuild as any)?.ticketConfig;
      }

      const managerRoleId = panelConfig?.managerRoleId;
      if (managerRoleId) {
        const member = interaction.member as GuildMember;
        isManager = member?.roles?.cache?.has(managerRoleId);
      }
    }
    
    if (!isCreator && !isWhitelisted && !isManager) {
      await interaction.reply({ content: "🚫 **Access Denied** — Only the ticket creator or authorized staff can close this ticket.", ephemeral: true });
      return;
    }

    await interaction.reply({
      content: isThread
        ? `🔒 Ticket is being closed by <@${interaction.user.id}>...`
        : `🔒 Ticket is being closed by <@${interaction.user.id}>. Saving transcript and deleting this channel in a few seconds...`,
    });

    // Build the ticket transcript before closing/deleting the channel
    let transcriptBuffer: Buffer | null = null;
    let transcriptFileName = `transcript-${interaction.channel.name}.txt`.slice(0, 90);
    let transcriptEmbed: EmbedBuilder | null = null;

    try {
      const collectedMessages: any[] = [];
      let lastId: string | undefined;
      for (let page = 0; page < 20; page++) {
        const batch: any = await interaction.channel.messages.fetch({
          limit: 100,
          ...(lastId ? { before: lastId } : {}),
        });
        if (!batch || batch.size === 0) break;
        collectedMessages.push(...Array.from(batch.values()));
        lastId = batch.last()?.id;
        if (batch.size < 100) break;
      }

      const chronological = collectedMessages.reverse();
      const lines: string[] = [
        `============================================================`,
        `GHOST CORP - TICKET TRANSCRIPT`,
        `Server: ${interaction.guild?.name || "Unknown"} (${interaction.guildId || ""})`,
        `Channel: #${interaction.channel.name} (${interaction.channel.id})`,
        `Topic: ${interaction.channel.topic || "N/A"}`,
        `Closed By: ${interaction.user.tag} (${interaction.user.id})`,
        `Closed At: ${new Date().toISOString()}`,
        `Total Messages: ${chronological.length}`,
        `============================================================`,
        ``,
      ];

      for (const msg of chronological) {
        const timestamp = msg.createdAt ? new Date(msg.createdAt).toISOString() : "";
        const author = msg.author ? `${msg.author.tag} (${msg.author.id})` : "Unknown";
        const content = msg.content || "";
        lines.push(`[${timestamp}] ${author}: ${content}`);
        if (msg.embeds && msg.embeds.length > 0) {
          for (const emb of msg.embeds) {
            if (emb.title || emb.description) {
              lines.push(`  [Embed] ${emb.title || ""} - ${(emb.description || "").replace(/\n/g, " ")}`);
            }
          }
        }
        if (msg.attachments && msg.attachments.size > 0) {
          for (const att of msg.attachments.values()) {
            lines.push(`  [Attachment] ${att.url}`);
          }
        }
      }

      transcriptBuffer = Buffer.from(lines.join("\n"), "utf-8");
      transcriptEmbed = new EmbedBuilder()
        .setTitle("📜 Ticket Transcript")
        .setColor(0x10b981)
        .addFields(
          { name: "Server", value: interaction.guild?.name || "Server", inline: true },
          { name: "Ticket Channel", value: `#${interaction.channel.name}`, inline: true },
          { name: "Ticket Owner", value: creatorId ? `<@${creatorId}>` : "Unknown", inline: true },
          { name: "Closed By", value: `<@${interaction.user.id}>`, inline: true },
          { name: "Messages Saved", value: `${chronological.length}`, inline: true }
        )
        .setTimestamp();
    } catch (buildErr) {
      logger.error({ buildErr }, "Failed to build ticket transcript");
    }

    // 1. Save permanent transcript to the allocated transcript channel (visible only to allocated manager role + admins)
    if (transcriptBuffer && transcriptEmbed && panelConfig?.transcriptChannelId && interaction.guild) {
      try {
        const transcriptChannel = await interaction.guild.channels.fetch(panelConfig.transcriptChannelId).catch(() => null);
        if (transcriptChannel && transcriptChannel.type === ChannelType.GuildText) {
          await transcriptChannel.permissionOverwrites.edit(interaction.guild.id, {
            ViewChannel: false,
          }).catch(() => {});

          await transcriptChannel.permissionOverwrites.edit(interaction.client.user.id, {
            ViewChannel: true,
            SendMessages: true,
            EmbedLinks: true,
            AttachFiles: true,
            ReadMessageHistory: true,
          }).catch(() => {});

          if (panelConfig.managerRoleId) {
            await transcriptChannel.permissionOverwrites.edit(panelConfig.managerRoleId, {
              ViewChannel: true,
              ReadMessageHistory: true,
            }).catch(() => {});
          }

          await transcriptChannel.send({
            embeds: [transcriptEmbed],
            files: [new AttachmentBuilder(transcriptBuffer, { name: transcriptFileName })],
          });
        }
      } catch (transcriptErr) {
        logger.error({ transcriptErr }, "Failed to save ticket transcript to channel");
      }
    }

    // 2. Send transcript to DM of the ticket creator and/or allocated DM user
    if (transcriptBuffer && transcriptEmbed) {
      const dmRecipients = new Set<string>();
      if (creatorId) dmRecipients.add(creatorId);
      if (panelConfig?.transcriptDmUserId && String(panelConfig.transcriptDmUserId).trim()) {
        dmRecipients.add(String(panelConfig.transcriptDmUserId).trim());
      }

      for (const userId of dmRecipients) {
        try {
          const targetUser = await interaction.client.users.fetch(userId).catch(() => null);
          if (targetUser) {
            await targetUser.send({
              content: `Here is the transcript for ticket **#${interaction.channel.name}** in **${interaction.guild?.name || "the server"}**:`,
              embeds: [transcriptEmbed],
              files: [new AttachmentBuilder(transcriptBuffer, { name: transcriptFileName })],
            }).catch((dmErr: any) => {
              logger.warn({ userId, err: dmErr?.message }, "Could not DM ticket transcript to user");
            });
          }
        } catch (dmLoopErr) {
          logger.warn({ userId, dmLoopErr }, "Failed fetching user for transcript DM");
        }
      }
    }

    if (isThread) {
      // Lock and archive legacy thread
      await interaction.channel.setLocked(true, `Closed by ${interaction.user.tag}`);
      await interaction.channel.setArchived(true, `Closed by ${interaction.user.tag}`);
    } else {
      // Automatically delete the ticket channel after a brief delay so the closing message is visible
      const channelToDelete = interaction.channel;
      const closedByTag = interaction.user.tag;
      setTimeout(() => {
        channelToDelete.delete(`Ticket closed by ${closedByTag}`).catch((delErr: any) => {
          logger.error({ delErr, channelId: channelToDelete.id }, "Failed to delete closed ticket channel");
        });
      }, 3000);
    }
  } catch (error: any) {
    logger.error({ error }, "Error processing close ticket button click");
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({ content: "❌ Failed to close the ticket.", ephemeral: true });
    }
  }
}

/**
 * Handles selection of a ticket channel from the dropdown menu.
 */
async function handleTicketChannelSelect(interaction: any): Promise<void> {
  try {
    const selectedChannelId = interaction.values?.[0];
    if (!selectedChannelId || !interaction.guild) return;

    const channel = await interaction.guild.channels.fetch(selectedChannelId).catch(() => null);
    const member = interaction.member as GuildMember | null;

    if (!channel || !member || !channel.permissionsFor(member)?.has(PermissionFlagsBits.ViewChannel)) {
      await interaction.reply({
        content: "🚫 You do not have permission to view that ticket channel.",
        ephemeral: true,
      });
      return;
    }

    const jumpBtn = new ButtonBuilder()
      .setLabel(`Go to #${channel.name}`.slice(0, 80))
      .setStyle(ButtonStyle.Link)
      .setURL(`https://discord.com/channels/${interaction.guildId}/${channel.id}`)
      .setEmoji("🔗");

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(jumpBtn);

    await interaction.reply({
      content: `📍 **Jump to Ticket:** <#${channel.id}>`,
      components: [row],
      ephemeral: true,
    });
  } catch (error: any) {
    logger.error({ error }, "Error handling ticket channel select");
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({ content: "❌ Failed to open the selected ticket channel.", ephemeral: true }).catch(() => {});
    }
  }
}

/**
 * Handles clicks on the music player control buttons.
 */
async function handleMusicButton(interaction: any): Promise<void> {
  const guildId = interaction.guildId;
  if (!guildId) return;

  const dbGuild = await Guild.findOne({ guildId }).lean();
  const verifiedRoleId: string | undefined = (dbGuild as any)?.verificationConfig?.roleId;
  if (verifiedRoleId) {
    const member = interaction.member as GuildMember | null;
    const isAdmin = !!member?.permissions?.has(PermissionFlagsBits.Administrator);
    const isVerified = !!member?.roles?.cache?.has(verifiedRoleId);
    const commandWhitelist: string[] = (dbGuild as any)?.commandWhitelistedUsers ?? [];
    const isWhitelisted = commandWhitelist.includes(interaction.user.id);
    if (!isVerified && !isAdmin && !isWhitelisted) {
      await interaction.reply({
        content: `🚫 **Verification Required** — Only members with the <@&${verifiedRoleId}> role can use music controls.`,
        ephemeral: true,
      });
      return;
    }
  }

  const id = interaction.customId;
  if (id === "music_pause") {
    const res = togglePause(guildId);
    if (!res) {
      await interaction.reply({ content: "ℹ️ Nothing is currently playing.", ephemeral: true });
      return;
    }
    await interaction.update({ components: [buildMusicControlRow(res.paused)] }).catch(async () => {
      await interaction.reply({
        content: res.paused ? "⏸️ Playback paused." : "▶️ Playback resumed.",
        ephemeral: true,
      });
    });
  } else if (id === "music_skip") {
    const skipped = skipTrack(guildId);
    await interaction.reply({
      content: skipped ? `⏭️ Skipped **${skipped.title}** (by <@${interaction.user.id}>)` : "ℹ️ Nothing to skip.",
      ephemeral: !skipped,
    });
  } else if (id === "music_shuffle") {
    const count = shuffleQueue(guildId);
    await interaction.reply({
      content: count > 1 ? `🔀 Shuffled **${count}** upcoming tracks!` : "ℹ️ Not enough tracks in queue to shuffle.",
      ephemeral: count <= 1,
    });
  } else if (id === "music_queue") {
    const snap = getQueueSnapshot(guildId);
    if (!snap || (!snap.current && snap.queue.length === 0)) {
      await interaction.reply({ content: "📭 The queue is currently empty.", ephemeral: true });
      return;
    }
    const lines = snap.queue
      .slice(0, 10)
      .map((t, i) => `**${i + 1}.** ${t.title} \`(${t.duration})\``)
      .join("\n");
    await interaction.reply({
      content: `🎶 **Now:** ${snap.current?.title || "None"}\n\n${lines || "*No upcoming tracks.*"}`,
      ephemeral: true,
    });
  } else if (id === "music_stop") {
    cleanupGuildMusic(guildId);
    await interaction.reply(`⏹️ Music stopped and disconnected by <@${interaction.user.id}>.`);
  }
}

export async function handleInteraction(interaction: Interaction) {
  // Handle string select menu interactions
  if (interaction.isStringSelectMenu()) {
    if (interaction.customId.startsWith("create_ticket_select_")) {
      await handleTicketProductSelect(interaction).catch((err) => {
        logger.error({ err }, "Failed handling ticket product select");
      });
    } else if (interaction.customId === "ticket_channel_select") {
      await handleTicketChannelSelect(interaction).catch((err) => {
        logger.error({ err }, "Failed handling ticket channel select");
      });
    }
    return;
  }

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
    } else if (interaction.customId.startsWith("music_")) {
      await handleMusicButton(interaction).catch((err) => {
        logger.error({ err }, "Failed handling music button click");
      });
    } else if (interaction.customId.startsWith("playlist_play_btn:")) {
      const parts = interaction.customId.split(":");
      const shuffle = parts[1] === "1";
      const idx = parseInt(parts[2] || "0", 10);
      await playGuildPlaylistByIndex(interaction, idx, shuffle).catch((err) => {
        logger.error({ err }, "Failed handling playlist play button click");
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

    // ── Command Access Whitelist & Verified Music Access ──────────────────
    // Music commands (excluding admin-only /playlist create|add|remove|delete)
    // can be used by any verified member (using verificationConfig.roleId).
    if (interaction.guildId) {
      const dbGuild = await Guild.findOne({ guildId: interaction.guildId }).lean();
      const commandWhitelist: string[] = (dbGuild as any)?.commandWhitelistedUsers ?? [];
      const verifiedRoleId: string | undefined = (dbGuild as any)?.verificationConfig?.roleId;
      const member = interaction.member as GuildMember | null;
      const isAdmin = !!member?.permissions?.has(PermissionFlagsBits.Administrator);
      const isVerified = !!verifiedRoleId && !!member?.roles?.cache?.has(verifiedRoleId);
      const isWhitelisted = commandWhitelist.includes(interaction.user.id);

      const isMusicCommand = ["play", "skip", "stop", "pause", "queue", "nowplaying", "playlist", "playlistplay"].includes(
        interaction.commandName
      );
      const subCommand = interaction.options.getSubcommand(false);
      const isAdminPlaylistSub =
        interaction.commandName === "playlist" &&
        ["create", "add", "remove", "delete"].includes(subCommand || "");

      if (isMusicCommand && !isAdminPlaylistSub) {
        const allowed = verifiedRoleId
          ? isVerified || isAdmin || isWhitelisted
          : commandWhitelist.length === 0 || isWhitelisted || isAdmin;

        if (!allowed) {
          const msg = verifiedRoleId
            ? `🚫 **Verification Required** — Only members with the <@&${verifiedRoleId}> role can use music commands.`
            : "🚫 **Access Denied** — You are not authorised to use bot commands in this server.";
          if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ content: msg, ephemeral: true });
          } else {
            await interaction.reply({ content: msg, ephemeral: true });
          }
          return;
        }
      } else if (commandWhitelist.length > 0 && !isWhitelisted) {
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
