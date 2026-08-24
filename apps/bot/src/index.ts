import { GhostClient } from "./client";
import { logger } from "@ghost-corp/shared";
import { connectDatabase, connectRedis } from "@ghost-corp/database";
import { initYoutubeTracker } from "./services/youtubeService";
import { initializeInviteCache } from "./utils/inviteTracker";
import { EmbedBuilder, WebhookClient } from "discord.js";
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
const STATUS_WEBHOOK_URL = process.env.STATUS_WEBHOOK_URL;
const STATUS_ROLE_ID = process.env.STATUS_ROLE_ID;

let isShuttingDown = false;

async function notifyShutdown(reason: string) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  
  logger.warn(`Shutting down due to: ${reason}`);
  if (!STATUS_WEBHOOK_URL) return;

  try {
    const embed = new EmbedBuilder()
      .setTitle("⚠️ Bot Offline")
      .setDescription(`The bot is going offline.\n**Reason:** ${reason}`)
      .setColor(0xff0000)
      .setTimestamp();
      
    const webhook = new WebhookClient({ url: STATUS_WEBHOOK_URL });
    const messageContent = STATUS_ROLE_ID ? `<@&${STATUS_ROLE_ID}>` : undefined;
    
    await webhook.send({ 
      content: messageContent,
      embeds: [embed] 
    });
  } catch (err) {
    logger.error({ err }, "Failed to send shutdown webhook");
  }
}

// Graceful shutdown handlers
process.on("SIGINT", async () => {
  await notifyShutdown("**Manual Stop:** The bot was manually shut down via terminal.");
  process.exit(0);
});

process.on("SIGTERM", async () => {
  await notifyShutdown("**System Restart/Stop:** The hosting provider (Render) is restarting or shutting down the bot.");
  process.exit(0);
});

process.on("uncaughtException", async (error) => {
  logger.fatal({ error }, "Uncaught Exception");
  const details = error.stack || error.message;
  await notifyShutdown(`**Crash (Uncaught Exception):**\n\`\`\`\n${details}\n\`\`\``);
  process.exit(1);
});

process.on("unhandledRejection", async (reason) => {
  logger.fatal({ reason }, "Unhandled Rejection");
  const details = reason instanceof Error ? (reason.stack || reason.message) : String(reason);
  await notifyShutdown(`**Crash (Unhandled Promise Rejection):**\n\`\`\`\n${details}\n\`\`\``);
  process.exit(1);
});

async function start() {
  logger.info("Initializing Ghost Corporation Discord client bootloader...");

  // Connect to MongoDB and Redis
  try {
    await connectDatabase(MONGO_URI);
    connectRedis(REDIS_URL);
    // Warm up the database connection so the first query doesn't cause Discord interactions to timeout
    const { Guild } = await import("@ghost-corp/database");
    await Guild.findOne().lean().catch(() => {});
    logger.info("Database connection warmed up successfully.");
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
      initializeInviteCache(client);
      // Auto-deploy slash commands
      try {
        const commandsData = client.commands.map(cmd => cmd.data.toJSON());
        await client.application?.commands.set(commandsData);
        logger.info(`Successfully auto-deployed ${commandsData.length} slash commands to Discord on boot.`);
      } catch (err) {
        logger.error({ err }, "Failed to auto-deploy slash commands");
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
