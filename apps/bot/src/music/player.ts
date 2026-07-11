import { Player } from "discord-player";
import { DefaultExtractors } from "@discord-player/extractor";
import { EmbedBuilder } from "discord.js";
import { logger } from "@ghost-corp/shared";

process.env.FFMPEG_PATH = require("ffmpeg-static");

let player: Player | null = null;

export async function initMusicPlayer(client: any) {
  if (player) return player;

  player = new Player(client);

  // Use YoutubeiExtractor for better IP block resistance and bypass
  // Must be registered BEFORE DefaultExtractors to take priority for YouTube links
  const { YoutubeiExtractor } = require("discord-player-youtubei");
  if (YoutubeiExtractor) {
    await player.extractors.register(YoutubeiExtractor, {
      streamOptions: {
        useClient: "ANDROID", // Better success rate against bot-blocks
      },
    });
  }

  // Load standard extractors after
  await player.extractors.loadMulti(DefaultExtractors);

  // Set up event listeners for music playback
  player.events.on("playerStart", (queue: any, track: any) => {
    try {
      if (queue.metadata?.channel) {
        const embed = new EmbedBuilder()
          .setTitle("🎶 Now Playing")
          .setDescription(`**[${track.title}](${track.url})**\nRequested by: ${track.requestedBy}`)
          .setThumbnail(track.thumbnail)
          .setColor(0x10b981) // Emerald Green
          .setTimestamp();
        
        queue.metadata.channel.send({ embeds: [embed] }).catch(() => {});
      }
    } catch (err) {
      logger.error({ err }, "Error sending playerStart message");
    }
  });

  player.events.on("emptyQueue", (queue: any) => {
    try {
      if (queue.metadata?.channel) {
        queue.metadata.channel.send("✅ **Queue has finished.**").catch(() => {});
      }
    } catch (err) {
      logger.error({ err }, "Error sending emptyQueue message");
    }
  });

  player.events.on("error", (queue: any, error: any) => {
    logger.error({ error }, `Player error in guild ${queue.guild.id}`);
  });

  player.events.on("playerError", (queue: any, error: any) => {
    logger.error({ error }, `Player stream error in guild ${queue.guild.id}`);
  });

  return player;
}

export function getPlayer(): Player {
  if (!player) {
    throw new Error("Music Player has not been initialized yet!");
  }
  return player;
}
