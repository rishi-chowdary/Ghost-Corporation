import { REST, Routes } from "discord.js";
import { pingCommand } from "../commands/ping";
import { warnCommand } from "../commands/warn";
import { kickCommand } from "../commands/kick";
import { banCommand } from "../commands/ban";
import { timeoutCommand } from "../commands/timeout";
import { lockdownCommand } from "../commands/lockdown";
import { youtubeCommand } from "../commands/youtube";
import { verificationCommand } from "../commands/verification";
import { cleanCommand } from "../commands/clean";
import { deleteCommand } from "../commands/delete";
import { playCommand } from "../commands/play";
import { skipCommand } from "../commands/skip";
import { stopCommand } from "../commands/stop";
import { pauseCommand } from "../commands/pause";
import { queueCommand } from "../commands/queue";
import { nowPlayingCommand } from "../commands/nowplaying";
import { playlistCommand } from "../commands/playlist";
import { playlistPlayCommand } from "../commands/playlistplay";
import dotenv from "dotenv";
import path from "path";

// Load configuration keys from workspace root
dotenv.config({ path: path.resolve(__dirname, "../../../../.env") });
dotenv.config();

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.DISCORD_CLIENT_ID;

if (!token || !clientId || token === "your_bot_token_here") {
  console.error(
    "Error: Missing or default values found for DISCORD_TOKEN/DISCORD_CLIENT_ID. Please update your root .env file."
  );
  process.exit(1);
}

const commands = [
  pingCommand.data.toJSON(),
  warnCommand.data.toJSON(),
  kickCommand.data.toJSON(),
  banCommand.data.toJSON(),
  timeoutCommand.data.toJSON(),
  lockdownCommand.data.toJSON(),
  youtubeCommand.data.toJSON(),
  verificationCommand.data.toJSON(),
  cleanCommand.data.toJSON(),
  deleteCommand.data.toJSON(),
  playCommand.data.toJSON(),
  skipCommand.data.toJSON(),
  stopCommand.data.toJSON(),
  pauseCommand.data.toJSON(),
  queueCommand.data.toJSON(),
  nowPlayingCommand.data.toJSON(),
  playlistCommand.data.toJSON(),
  playlistPlayCommand.data.toJSON(),
];


const rest = new REST({ version: "10" }).setToken(token);

(async () => {
  try {
    console.log(
      `Started refreshing ${commands.length} application (/) commands...`
    );

    const data: any = await rest.put(Routes.applicationCommands(clientId), {
      body: commands,
    });

    console.log(
      `Successfully reloaded ${data.length} global application (/) commands.`
    );
  } catch (error) {
    console.error("Failed to deploy slash commands to Discord Gateway:", error);
  }
})();
