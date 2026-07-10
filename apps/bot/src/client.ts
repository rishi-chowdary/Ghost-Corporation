import { Client, ClientOptions, Collection, GatewayIntentBits } from "discord.js";
import { logger } from "@ghost-corp/shared";
import { handleInteraction } from "./events/interactionCreate";
import { handleMessageCreate } from "./events/messageCreate";
import { handleGuildMemberAdd } from "./events/guildMemberAdd";
import { handleChannelDelete } from "./events/channelDelete";
import { handleRoleDelete } from "./events/roleDelete";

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
import { playCommand } from "./commands/play";
import { skipCommand } from "./commands/skip";
import { stopCommand } from "./commands/stop";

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
      playCommand,
      skipCommand,
      stopCommand,
    ];

    for (const command of commandList) {
      this.commands.set(command.data.name, command);
    }
  }
}

export default GhostClient;
