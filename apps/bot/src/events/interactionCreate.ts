import { Interaction, GuildMember } from "discord.js";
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

    // Attempt to add the role
    await member.roles.add(config.roleId);

    await interaction.editReply(
      `✅ **Verification Successful!**\n` +
      `You have been granted access to the server.`
    );
  } catch (error: any) {
    logger.error(
      { error, userId: interaction.user.id, guildId },
      "Error processing member verification button click"
    );

    if (error.code === 50013) {
      await interaction.editReply(
        "❌ **Missing Permissions**: The bot was unable to assign the verified role.\n" +
        "Server administrators must move the **GHOST CORPORATION** bot role *above* the target verified role in the Discord server settings."
      );
    } else {
      await interaction.editReply(
        "❌ An unexpected error occurred during verification. Please try again later or contact an administrator."
      );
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
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp({ content: errorMessage, ephemeral: true });
    } else {
      await interaction.reply({ content: errorMessage, ephemeral: true });
    }
  }
}

export default handleInteraction;
