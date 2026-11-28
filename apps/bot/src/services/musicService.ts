import {
  AudioPlayer,
  AudioPlayerStatus,
  createAudioPlayer,
  createAudioResource,
  entersState,
  joinVoiceChannel,
  NoSubscriberBehavior,
  StreamType,
  VoiceConnection,
  VoiceConnectionStatus,
} from "@discordjs/voice";
import ytdl from "@distube/ytdl-core";
import ytSearch from "yt-search";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  Guild,
  TextBasedChannel,
  VoiceBasedChannel,
} from "discord.js";
import { logger } from "@ghost-corp/shared";

// Ensure prism-media / @discordjs/voice resolves the bundled static ffmpeg binary
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const ffmpegStaticPath: string | null = require("ffmpeg-static");
  if (ffmpegStaticPath && !process.env.FFMPEG_PATH) {
    process.env.FFMPEG_PATH = ffmpegStaticPath;
  }
} catch {
  // Fallback to system ffmpeg if available
}

export interface MusicTrack {
  title: string;
  url: string;
  duration: string;
  thumbnail: string;
  requestedBy: string;
}

interface GuildMusicState {
  guildId: string;
  voiceChannelId: string;
  textChannel: TextBasedChannel | null;
  connection: VoiceConnection;
  player: AudioPlayer;
  queue: MusicTrack[];
  current: MusicTrack | null;
  isPaused: boolean;
  idleTimer?: NodeJS.Timeout;
}

const guildMusicMap = new Map<string, GuildMusicState>();

export function buildMusicControlRow(isPaused = false): ActionRowBuilder<ButtonBuilder> {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId("music_pause")
      .setLabel(isPaused ? "Resume" : "Pause")
      .setStyle(ButtonStyle.Secondary)
      .setEmoji(isPaused ? "▶️" : "⏸️"),
    new ButtonBuilder()
      .setCustomId("music_skip")
      .setLabel("Skip")
      .setStyle(ButtonStyle.Primary)
      .setEmoji("⏭️"),
    new ButtonBuilder()
      .setCustomId("music_shuffle")
      .setLabel("Shuffle")
      .setStyle(ButtonStyle.Secondary)
      .setEmoji("🔀"),
    new ButtonBuilder()
      .setCustomId("music_queue")
      .setLabel("Queue")
      .setStyle(ButtonStyle.Secondary)
      .setEmoji("📜"),
    new ButtonBuilder()
      .setCustomId("music_stop")
      .setLabel("Stop")
      .setStyle(ButtonStyle.Danger)
      .setEmoji("⏹️")
  );
}

/**
 * Resolves a song name, YouTube video link, or YouTube playlist link into MusicTrack[].
 */
export async function resolveMusicQuery(query: string, requestedBy: string): Promise<MusicTrack[]> {
  const trimmed = query.trim();

  // Check if it's a YouTube playlist URL (without a specific video or explicit playlist)
  const listMatch = trimmed.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  if (listMatch && !ytdl.validateURL(trimmed)) {
    const playlist = await ytSearch({ listId: listMatch[1] });
    if (playlist && playlist.videos && playlist.videos.length > 0) {
      return playlist.videos.slice(0, 50).map((v: any) => ({
        title: v.title,
        url: `https://www.youtube.com/watch?v=${v.videoId}`,
        duration: v.duration?.timestamp || "Live",
        thumbnail: v.thumbnail || "",
        requestedBy,
      }));
    }
  }

  // Direct YouTube video URL
  if (ytdl.validateURL(trimmed)) {
    const info = await ytdl.getBasicInfo(trimmed);
    const details = info.videoDetails;
    const secs = parseInt(details.lengthSeconds || "0", 10);
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    const duration = secs > 0 ? `${mins}:${rem.toString().padStart(2, "0")}` : "Live";

    return [
      {
        title: details.title,
        url: details.video_url,
        duration,
        thumbnail: details.thumbnails?.[details.thumbnails.length - 1]?.url || "",
        requestedBy,
      },
    ];
  }

  // Search by song name
  const searchRes = await ytSearch(trimmed);
  const top = searchRes.videos?.[0];
  if (!top) return [];

  return [
    {
      title: top.title,
      url: top.url,
      duration: top.timestamp || "Live",
      thumbnail: top.thumbnail || "",
      requestedBy,
    },
  ];
}

function clearIdleTimer(state: GuildMusicState) {
  if (state.idleTimer) {
    clearTimeout(state.idleTimer);
    state.idleTimer = undefined;
  }
}

function scheduleIdleDisconnect(guildId: string) {
  const state = guildMusicMap.get(guildId);
  if (!state) return;
  clearIdleTimer(state);
  state.idleTimer = setTimeout(() => {
    const current = guildMusicMap.get(guildId);
    if (current && !current.current && current.queue.length === 0) {
      cleanupGuildMusic(guildId);
    }
  }, 120_000);
}

export function cleanupGuildMusic(guildId: string) {
  const state = guildMusicMap.get(guildId);
  if (!state) return;
  clearIdleTimer(state);
  state.queue = [];
  state.current = null;
  try {
    state.player.stop(true);
  } catch {
    // ignore
  }
  try {
    state.connection.destroy();
  } catch {
    // ignore
  }
  guildMusicMap.delete(guildId);
}

async function playNextTrack(guildId: string): Promise<void> {
  const state = guildMusicMap.get(guildId);
  if (!state) return;

  const next = state.queue.shift();
  if (!next) {
    state.current = null;
    state.isPaused = false;
    scheduleIdleDisconnect(guildId);
    return;
  }

  clearIdleTimer(state);
  state.current = next;
  state.isPaused = false;

  try {
    const stream = ytdl(next.url, {
      filter: "audioonly",
      quality: "highestaudio",
      highWaterMark: 1 << 25,
    });

    stream.on("error", (err) => {
      logger.error({ err, guildId, url: next.url }, "ytdl stream error");
    });

    const resource = createAudioResource(stream, {
      inputType: StreamType.Arbitrary,
    });

    state.player.play(resource);

    if (state.textChannel && "send" in state.textChannel) {
      const embed = new EmbedBuilder()
        .setTitle("🎶 Now Playing")
        .setDescription(`**[${next.title}](${next.url})**`)
        .addFields(
          { name: "Duration", value: `\`${next.duration}\``, inline: true },
          { name: "Requested By", value: next.requestedBy, inline: true },
          { name: "Up Next", value: `${state.queue.length} track(s)`, inline: true }
        )
        .setColor(0x10b981)
        .setTimestamp();

      if (next.thumbnail) {
        embed.setThumbnail(next.thumbnail);
      }

      await state.textChannel
        .send({
          embeds: [embed],
          components: [buildMusicControlRow(false)],
        })
        .catch(() => {});
    }
  } catch (err) {
    logger.error({ err, guildId, track: next.title }, "Failed to play track, skipping");
    await playNextTrack(guildId);
  }
}

export async function enqueueTracks(
  guild: Guild,
  voiceChannel: VoiceBasedChannel,
  textChannel: TextBasedChannel | null,
  tracks: MusicTrack[]
): Promise<{ startedImmediately: boolean; queueLength: number }> {
  let state = guildMusicMap.get(guild.id);

  if (!state) {
    if (!voiceChannel.joinable) {
      throw new Error("I do not have permission to join your voice channel.");
    }
    if ("speakable" in voiceChannel && !voiceChannel.speakable) {
      throw new Error("I do not have permission to speak in your voice channel.");
    }

    const connection = joinVoiceChannel({
      channelId: voiceChannel.id,
      guildId: guild.id,
      adapterCreator: guild.voiceAdapterCreator as any,
      selfDeaf: true,
    });

    connection.on("error", (err) => {
      logger.error({ err, guildId: guild.id }, "VoiceConnection error");
    });

    await entersState(connection, VoiceConnectionStatus.Ready, 20_000).catch((err) => {
      logger.error({ err, guildId: guild.id, status: connection.state.status }, "VoiceConnection failed to reach Ready");
      connection.destroy();
      throw new Error("Could not connect to the voice channel in time. Please check bot Connect/Speak permissions and try again.");
    });

    const player = createAudioPlayer({
      behaviors: {
        noSubscriber: NoSubscriberBehavior.Pause,
      },
    });

    connection.subscribe(player);

    state = {
      guildId: guild.id,
      voiceChannelId: voiceChannel.id,
      textChannel,
      connection,
      player,
      queue: [],
      current: null,
      isPaused: false,
    };

    player.on(AudioPlayerStatus.Idle, () => {
      playNextTrack(guild.id).catch((err) => {
        logger.error({ err, guildId: guild.id }, "Error advancing to next track");
      });
    });

    player.on("error", (err) => {
      logger.error({ err, guildId: guild.id }, "AudioPlayer error");
      playNextTrack(guild.id).catch(() => {});
    });

    connection.on(VoiceConnectionStatus.Disconnected, async () => {
      try {
        await Promise.race([
          entersState(connection, VoiceConnectionStatus.Signalling, 5_000),
          entersState(connection, VoiceConnectionStatus.Connecting, 5_000),
        ]);
      } catch {
        cleanupGuildMusic(guild.id);
      }
    });

    guildMusicMap.set(guild.id, state);
  } else {
    state.textChannel = textChannel;
  }

  state.queue.push(...tracks);

  const startedImmediately = !state.current && state.player.state.status === AudioPlayerStatus.Idle;
  if (startedImmediately) {
    await playNextTrack(guild.id);
  }

  return {
    startedImmediately,
    queueLength: state.queue.length,
  };
}

export function skipTrack(guildId: string): MusicTrack | null {
  const state = guildMusicMap.get(guildId);
  if (!state || !state.current) return null;
  const skipped = state.current;
  state.player.stop(true);
  return skipped;
}

export function togglePause(guildId: string): { paused: boolean; track: MusicTrack | null } | null {
  const state = guildMusicMap.get(guildId);
  if (!state || !state.current) return null;
  if (state.isPaused) {
    state.player.unpause();
    state.isPaused = false;
  } else {
    state.player.pause();
    state.isPaused = true;
  }
  return { paused: state.isPaused, track: state.current };
}

export function shuffleQueue(guildId: string): number {
  const state = guildMusicMap.get(guildId);
  if (!state || state.queue.length < 2) return state?.queue.length ?? 0;
  for (let i = state.queue.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [state.queue[i], state.queue[j]] = [state.queue[j], state.queue[i]];
  }
  return state.queue.length;
}

export function getQueueSnapshot(guildId: string): {
  current: MusicTrack | null;
  queue: MusicTrack[];
  isPaused: boolean;
  voiceChannelId: string;
} | null {
  const state = guildMusicMap.get(guildId);
  if (!state) return null;
  return {
    current: state.current,
    queue: [...state.queue],
    isPaused: state.isPaused,
    voiceChannelId: state.voiceChannelId,
  };
}

