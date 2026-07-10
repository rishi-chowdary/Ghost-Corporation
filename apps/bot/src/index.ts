import { GhostClient } from "./client";
import { logger } from "@ghost-corp/shared";
import { connectDatabase, connectRedis } from "@ghost-corp/database";
import { initYoutubeTracker } from "./services/youtubeService";
import dotenv from "dotenv";
import path from "path";
import http from "http";

// Load configuration variables
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });
dotenv.config();

const MONGO_URI =
  process.env.MONGO_URI || "mongodb://localhost:27017/ghost_corp";
const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";
const DISCORD_TOKEN = process.env.DISCORD_TOKEN;

async function start() {
  logger.info("Initializing Ghost Corporation Discord client bootloader...");

  // Connect to MongoDB and Redis
  try {
    await connectDatabase(MONGO_URI);
    connectRedis(REDIS_URL);
  } catch (error) {
    logger.warn(
      { error },
      "Database connection failed. Running Bot Client in offline mode."
    );
  }

  try {
    // Create client instance and load core components
    const client = new GhostClient();
    await client.loadEvents();
    await client.loadCommands();

    client.once("ready", async () => {
      logger.info(
        `Discord Gateway session established. Ready as: ${client.user?.tag || "Ghost Client"}`
      );
      initYoutubeTracker(client);
      // Auto-deploy slash commands
      try {
        const commandsData = client.commands.map(cmd => cmd.data.toJSON());
        await client.application?.commands.set(commandsData);
        logger.info(`Successfully auto-deployed ${commandsData.length} slash commands to Discord on boot.`);
      } catch (err) {
        logger.error({ err }, "Failed to auto-deploy slash commands");
      }

      // Load Music Player
      try {
        const { initMusicPlayer } = require("./music/player");
        const player = await initMusicPlayer(client);
        
        // 24/7 Music Setup Function
        const checkAndJoinMusicChannels = async () => {
          const { Guild } = require("@ghost-corp/database");
          const guilds = await Guild.find({ "musicConfig.enabled": true });
          
          for (const dbGuild of guilds) {
            if (dbGuild.musicConfig?.voiceChannelIds?.length) {
              try {
                const guild = await client.guilds.fetch(dbGuild.guildId).catch(() => null);
                if (guild) {
                  // Update Bot Nickname if set
                  if (dbGuild.musicConfig.botName) {
                    await guild.members.me?.setNickname(dbGuild.musicConfig.botName).catch(() => {});
                  }

                  // Connect to all configured voice channels
                  for (const channelId of dbGuild.musicConfig.voiceChannelIds) {
                    const channel = await guild.channels.fetch(channelId).catch(() => null);
                    if (channel && channel.isVoiceBased()) {
                      const queue = player.nodes.create(guild, {
                        selfDeaf: true,
                        leaveOnEmpty: false,
                        leaveOnEnd: false,
                        leaveOnStop: false,
                      });
                      
                      if (!queue.connection) {
                        await queue.connect(channel);
                        logger.info(`Connected to 24/7 music channel in guild ${guild.id}`);
                      }
                      break; // discord-player handles 1 connection per guild natively
                    }
                  }
                }
              } catch (err) {
                logger.error({ err, guildId: dbGuild.guildId }, "Failed to connect to 24/7 voice channels");
              }
            }
          }
        };

        // Run once on boot
        await checkAndJoinMusicChannels();

        // Run every 30 seconds to catch dashboard updates instantly without bot restart
        setInterval(checkAndJoinMusicChannels, 30000);
      } catch (err) {
        logger.error({ err }, "Failed to initialize music player on startup");
      }
    });

    // Dummy HTTP Server for Render free tier health checks
    const PORT = process.env.PORT || 3001;
    http.createServer((_req, res) => {
      res.writeHead(200, { "Content-Type": "text/plain" });
      res.write("Ghost Bot is healthy and running!\n");
      res.end();
    }).listen(PORT, () => {
      logger.info(`HTTP health check server running on port ${PORT}`);
    });

    if (!DISCORD_TOKEN || DISCORD_TOKEN === "your_bot_token_here") {
      logger.warn(
        "WARNING: DISCORD_TOKEN environment variable is not configured. Running client in offline validation mode."
      );
      logger.info(
        "Dry-run initialization successful. All dependencies mapped correctly."
      );
      return;
    }

    await client.login(DISCORD_TOKEN);
  } catch (error: any) {
    logger.fatal(
      { 
        errMessage: error?.message, 
        errStack: error?.stack,
        error 
      }, 
      "Critical: Failed to login to Discord Gateway"
    );
    process.exit(1);
  }
}

start();
export { start };
