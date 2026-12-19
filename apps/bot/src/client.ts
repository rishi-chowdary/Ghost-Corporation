import { Client, ClientOptions, Collection, GatewayIntentBits } from "discord.js";
import { logger } from "@ghost-corp/shared";
import { handleInteraction } from "./events/interactionCreate";
import { handleMessageCreate } from "./events/messageCreate";
import { handleGuildMemberAdd } from "./events/guildMemberAdd";
import { handleChannelDelete } from "./events/channelDelete";
import { handleRoleDelete } from "./events/roleDelete";
import { handleGuildBanAdd } from "./events/guildBanAdd";
import { handleGuildMemberRemove } from "./events/guildMemberRemove";
import { handleChannelCreate } from "./events/channelCreate";
import { handleChannelUpdate } from "./events/channelUpdate";
import { handleRoleCreate } from "./events/roleCreate";
import { handleRoleUpdate } from "./events/roleUpdate";
import { handleGuildUpdate } from "./events/guildUpdate";
import { handleInviteCreate } from "./events/inviteCreate";
import { handleInviteDelete } from "./events/inviteDelete";
import { handleMessageUpdate } from "./events/messageUpdate";

// Commands
import { pingCommand } from "./commands/ping";
import { warnCommand } from "./commands/warn";
import { kickCommand } from "./commands/kick";
import { banCommand } from "./commands/ban";
import { timeoutCommand } from "./commands/timeout";
import { lockdownCommand } from "./commands/lockdown";
import { youtubeCommand } from "./commands/youtube";
import { verificationCommand } from "./commands/verification";
import { cleanCommand } from "./commands/clean";
import { deleteCommand } from "./commands/delete";
import { playCommand } from "./commands/play";
import { skipCommand } from "./commands/skip";
import { stopCommand } from "./commands/stop";
import { pauseCommand } from "./commands/pause";
import { queueCommand } from "./commands/queue";
import { nowPlayingCommand } from "./commands/nowplaying";
import { playlistCommand } from "./commands/playlist";
import { playlistPlayCommand } from "./commands/playlistplay";

export interface BotCommand {
  data: {
    name: string;
    description: string;
    toJSON: () => any;
  };
  execute: (interaction: any) => Promise<void>;
}

export class GhostClient extends Client {
  public commands = new Collection<string, BotCommand>();

  constructor(options?: ClientOptions) {
    super(
      options || {
        intents: [
          GatewayIntentBits.Guilds,
          GatewayIntentBits.GuildMembers,
          GatewayIntentBits.GuildMessages,
          GatewayIntentBits.MessageContent, // Required for prefix triggers, anti-spam, and anti-link
          GatewayIntentBits.GuildVoiceStates,
          GatewayIntentBits.GuildInvites, // Required for invite tracking
        ],
      }
    );
  }

  public async loadEvents(): Promise<void> {
    logger.info("Initializing bot gateway event listeners...");

    // Interaction Gateway
    this.on("interactionCreate", (interaction) => {
      handleInteraction(interaction).catch((err) => {
        logger.error({ err }, "Unhandled error during interaction hook");
      });
    });

    // Anti-Spam Gateway
    this.on("messageCreate", (message) => {
      handleMessageCreate(message).catch((err) => {
        logger.error({ err }, "Unhandled error during messageCreate hook");
      });
    });

    this.on("messageUpdate", (oldMessage, newMessage) => {
      handleMessageUpdate(oldMessage, newMessage).catch((err) => {
        logger.error({ err }, "Unhandled error during messageUpdate hook");
      });
    });

    // Anti-Raid / Alt Detection Gateway
    this.on("guildMemberAdd", (member) => {
      handleGuildMemberAdd(member).catch((err) => {
        logger.error({ err }, "Unhandled error during guildMemberAdd hook");
      });
    });

    // Anti-Nuke Channel Deletion Gateway
    this.on("channelDelete", (channel) => {
      handleChannelDelete(channel).catch((err) => {
        logger.error({ err }, "Unhandled error during channelDelete hook");
      });
    });

    // Anti-Nuke Role Deletion Gateway
    this.on("roleDelete", (role) => {
      handleRoleDelete(role).catch((err) => {
        logger.error({ err }, "Unhandled error during roleDelete hook");
      });
    });

    // Anti-Nuke Enhancements
    this.on("guildBanAdd", (ban) => {
      handleGuildBanAdd(ban).catch((err) => logger.error({ err }, "Unhandled error during guildBanAdd hook"));
    });

    this.on("guildMemberRemove", (member) => {
      handleGuildMemberRemove(member).catch((err) => logger.error({ err }, "Unhandled error during guildMemberRemove hook"));
    });

    this.on("channelCreate", (channel) => {
      handleChannelCreate(channel as any).catch((err) => logger.error({ err }, "Unhandled error during channelCreate hook"));
    });

    this.on("channelUpdate", (oldChannel, newChannel) => {
      handleChannelUpdate(oldChannel as any, newChannel as any).catch((err) => logger.error({ err }, "Unhandled error during channelUpdate hook"));
    });

    this.on("roleCreate", (role) => {
      handleRoleCreate(role).catch((err) => logger.error({ err }, "Unhandled error during roleCreate hook"));
    });

    this.on("roleUpdate", (oldRole, newRole) => {
      handleRoleUpdate(oldRole, newRole).catch((err) => logger.error({ err }, "Unhandled error during roleUpdate hook"));
    });

    this.on("guildUpdate", (oldGuild, newGuild) => {
      handleGuildUpdate(oldGuild, newGuild).catch((err) => logger.error({ err }, "Unhandled error during guildUpdate hook"));
    });

    this.on("inviteCreate", (invite) => {
      handleInviteCreate(invite).catch((err) => logger.error({ err }, "Unhandled error during inviteCreate hook"));
    });

    this.on("inviteDelete", (invite) => {
      handleInviteDelete(invite as any).catch((err) => logger.error({ err }, "Unhandled error during inviteDelete hook"));
    });
  }

  public async loadCommands(): Promise<void> {
    logger.info("Registering slash command handlers...");

    const commandList: BotCommand[] = [
      pingCommand,
      warnCommand,
      kickCommand,
      banCommand,
      timeoutCommand,
      lockdownCommand,
      youtubeCommand,
      verificationCommand,
      cleanCommand,
      deleteCommand,
      playCommand,
      skipCommand,
      stopCommand,
      pauseCommand,
      queueCommand,
      nowPlayingCommand,
      playlistCommand,
      playlistPlayCommand,
    ];



    for (const command of commandList) {
      this.commands.set(command.data.name, command);
    }
  }
}

export default GhostClient;
