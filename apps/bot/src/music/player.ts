import { Player } from "discord-player";
import { DefaultExtractors } from "@discord-player/extractor";
import { YoutubeiExtractor } from "discord-player-youtubei";
import { EmbedBuilder } from "discord.js";
import { logger } from "@ghost-corp/shared";

if (!process.env.FFMPEG_PATH) {
  try {
    process.env.FFMPEG_PATH = require("ffmpeg-static");
  } catch (err) {
    // ffmpeg-static fallback
  }
}

let player: Player | null = null;

export async function initMusicPlayer(client: any) {
  if (player) return player;

  player = new Player(client);

  try {
    // Register modern Youtubei extractor for robust YouTube streaming
    await player.extractors.register(YoutubeiExtractor, {
      overrideBridgeMode: "yt",
      streamOptions: {
        useClient: "ANDROID",
      },
    });

  } catch (err) {
    logger.warn({ err }, "Could not load YoutubeiExtractor, falling back to standard extractors");
  }

  // Load standard default extractors (Spotify, SoundCloud, Apple Music, Attachment, etc.)
  try {
    await player.extractors.loadMulti(DefaultExtractors);
  } catch (err) {
    logger.warn({ err }, "Error loading default extractors");
  }

  // Set up event listeners for music playback
  player.events.on("playerStart", (queue: any, track: any) => {
    try {
      if (queue.metadata?.channel) {
        const embed = new EmbedBuilder()
          .setTitle("🎶 Now Playing")
          .setDescription(`**[${track.title}](${track.url})**`)
          .addFields(
            { name: "Duration", value: `\`${track.duration || "N/A"}\``, inline: true },
            { name: "Artist", value: track.author || "Unknown", inline: true },
            { name: "Requested by", value: track.requestedBy ? `<@${track.requestedBy.id}>` : "System", inline: true }
          )
          .setThumbnail(track.thumbnail || null)
          .setColor(0x10b981)
          .setTimestamp();

        queue.metadata.channel.send({ embeds: [embed] }).catch(() => {});
      }
    } catch (err) {
      logger.error({ err }, "Error sending playerStart message");
    }
  });

  player.events.on("audioTrackAdd", (queue: any, track: any) => {
    try {
      if (queue.metadata?.channel && queue.isPlaying()) {
        const embed = new EmbedBuilder()
          .setTitle("➕ Track Added to Queue")
          .setDescription(`**[${track.title}](${track.url})** (\`${track.duration || "N/A"}\`)`)
          .setColor(0x3b82f6)
          .setFooter({ text: `Requested by ${track.requestedBy?.username || "User"}` });

        queue.metadata.channel.send({ embeds: [embed] }).catch(() => {});
      }
    } catch (err) {
      logger.error({ err }, "Error sending audioTrackAdd message");
    }
  });

  player.events.on("audioTracksAdd", (queue: any, tracks: any[]) => {
    try {
      if (queue.metadata?.channel) {
        const embed = new EmbedBuilder()
          .setTitle("📚 Playlist Added to Queue")
          .setDescription(`Added **${tracks.length} tracks** to the queue!`)
          .setColor(0x8b5cf6);

        queue.metadata.channel.send({ embeds: [embed] }).catch(() => {});
      }
    } catch (err) {
      logger.error({ err }, "Error sending audioTracksAdd message");
    }
  });

  player.events.on("emptyQueue", (queue: any) => {
    try {
      if (queue.metadata?.channel) {
        queue.metadata.channel.send("✅ **Queue has finished playing.**").catch(() => {});
      }
    } catch (err) {
      logger.error({ err }, "Error sending emptyQueue message");
    }
  });

  player.events.on("error", (queue: any, error: any) => {
    logger.error({ error, guildId: queue?.guild?.id }, "Music player general error");
  });

  player.events.on("playerError", (queue: any, error: any) => {
    logger.error({ error, guildId: queue?.guild?.id }, "Music player stream playback error");
    if (queue?.metadata?.channel) {
      queue.metadata.channel.send(`⚠️ **Playback error:** Unable to stream audio track (${error?.message || "Stream error"})`).catch(() => {});
    }
  });

  return player;
}

export function getPlayer(): Player {
  if (!player) {
    throw new Error("Music Player has not been initialized yet!");
  }
  return player;
}
