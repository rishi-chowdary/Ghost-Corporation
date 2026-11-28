import {
  AudioPlayer,
  AudioPlayerStatus,
  createAudioPlayer,
  createAudioResource,
  entersState,
  generateDependencyReport,
  joinVoiceChannel,
  NoSubscriberBehavior,
  StreamType,
  VoiceConnection,
  VoiceConnectionStatus,
} from "@discordjs/voice";
import { spawn } from "child_process";
import ytdl from "@distube/ytdl-core";
import ytSearch from "yt-search";
import play from "play-dl";
import CryptoJS from "crypto-js";
import { Readable } from "stream";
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

let ffmpegPath = "ffmpeg";
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const ffmpegStaticPath: string | null = require("ffmpeg-static");
  if (ffmpegStaticPath) {
    ffmpegPath = ffmpegStaticPath;
    process.env.FFMPEG_PATH = ffmpegStaticPath;
  }
} catch {
  // Fallback to system ffmpeg if available
}

logger.info({ report: generateDependencyReport() }, "Discord Voice Dependency Report");

const PIPED_INSTANCES = [
  "https://pipedapi.kavin.rocks",
  "https://pipedapi.adminforge.de",
  "https://api.piped.private.coffee",
  "https://pipedapi.r4fo.com",
];

const INVIDIOUS_INSTANCES = [
  "https://inv.nadeko.net",
  "https://invidious.nerdvpn.de",
  "https://yewtu.be",
];

let soundcloudInitialized = false;
async function ensureSoundCloudReady() {
  if (soundcloudInitialized) return;
  try {
    const clientID = await play.getFreeClientID();
    await play.setToken({ soundcloud: { client_id: clientID } });
    soundcloudInitialized = true;
  } catch {
    // ignore if SoundCloud client ID fetch fails
  }
}

function extractYouTubeVideoId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

function formatDuration(secs: number): string {
  if (!secs || !Number.isFinite(secs) || secs <= 0) return "Live";
  const mins = Math.floor(secs / 60);
  const rem = Math.floor(secs % 60);
  return `${mins}:${rem.toString().padStart(2, "0")}`;
}

export interface MusicTrack {
  title: string;
  url: string;
  duration: string;
  thumbnail: string;
  requestedBy: string;
  source?: "youtube" | "soundcloud" | "direct";
  originalQuery?: string;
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

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

function decryptJioSaavnUrl(encryptedUrl: string, is320: boolean): string {
  const keyHex = CryptoJS.enc.Utf8.parse("38346591");
  const decrypted = CryptoJS.DES.decrypt(
    { ciphertext: CryptoJS.enc.Base64.parse(encryptedUrl) } as any,
    keyHex,
    { mode: CryptoJS.mode.ECB, padding: CryptoJS.pad.Pkcs7 }
  );
  const raw = decrypted.toString(CryptoJS.enc.Utf8);
  return raw.replace("_96.mp4", is320 ? "_320.mp4" : "_160.mp4");
}

async function searchJioSaavnTrack(query: string, requestedBy: string): Promise<MusicTrack | null> {
  try {
    const searchRes = await fetch(
      `https://www.jiosaavn.com/api.php?__call=search.getResults&_format=json&_marker=0&cc=in&includeMetaTags=1&q=${encodeURIComponent(query)}`,
      { headers: { "User-Agent": BROWSER_UA }, signal: AbortSignal.timeout(6000) }
    );
    if (!searchRes.ok) return null;
    const searchData: any = await searchRes.json();
    const first = searchData?.results?.[0];
    if (!first?.id) return null;

    const detailRes = await fetch(
      `https://www.jiosaavn.com/api.php?__call=song.getDetails&cc=in&_marker=0&_format=json&pids=${encodeURIComponent(first.id)}`,
      { headers: { "User-Agent": BROWSER_UA }, signal: AbortSignal.timeout(6000) }
    );
    if (!detailRes.ok) return null;
    const detailData: any = await detailRes.json();
    const song = detailData?.[first.id] || detailData?.songs?.[0];
    if (!song?.encrypted_media_url) return null;

    const streamUrl = decryptJioSaavnUrl(song.encrypted_media_url, song["320kbps"] === "true");
    if (!streamUrl || !streamUrl.startsWith("http")) return null;

    return {
      title: String(song.song || first.song || query).replace(/&quot;/g, '"').replace(/&amp;/g, "&"),
      url: streamUrl,
      duration: formatDuration(Number(song.duration || 0)),
      thumbnail: String(song.image || first.image || "").replace("150x150", "500x500"),
      requestedBy,
      source: "direct",
      originalQuery: query,
    };
  } catch {
    return null;
  }
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 6000): Promise<any | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "GhostCorpBot/1.0" },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function searchViaPiped(query: string, requestedBy: string): Promise<MusicTrack[]> {
  for (const base of PIPED_INSTANCES) {
    const data = await fetchJsonWithTimeout(`${base}/search?q=${encodeURIComponent(query)}&filter=videos`);
    const items: any[] = data?.items || [];
    const first = items.find((i) => i.type === "stream" || i.url?.includes("watch?v="));
    if (first) {
      const videoId = extractYouTubeVideoId(`https://www.youtube.com${first.url}`) || first.url?.replace("/watch?v=", "");
      if (videoId) {
        return [
          {
            title: first.title || query,
            url: `https://www.youtube.com/watch?v=${videoId}`,
            duration: formatDuration(Number(first.duration || 0)),
            thumbnail: first.thumbnail || "",
            requestedBy,
            source: "youtube",
          },
        ];
      }
    }
  }
  return [];
}

async function searchViaInvidious(query: string, requestedBy: string): Promise<MusicTrack[]> {
  for (const base of INVIDIOUS_INSTANCES) {
    const data = await fetchJsonWithTimeout(`${base}/api/v1/search?q=${encodeURIComponent(query)}&type=video`);
    if (Array.isArray(data) && data.length > 0 && data[0].videoId) {
      const v = data[0];
      return [
        {
          title: v.title || query,
          url: `https://www.youtube.com/watch?v=${v.videoId}`,
          duration: formatDuration(Number(v.lengthSeconds || 0)),
          thumbnail: v.videoThumbnails?.[0]?.url || "",
          requestedBy,
          source: "youtube",
        },
      ];
    }
  }
  return [];
}

async function getYouTubeInfoFallback(videoId: string, requestedBy: string): Promise<MusicTrack | null> {
  // 1. Try Piped
  for (const base of PIPED_INSTANCES) {
    const data = await fetchJsonWithTimeout(`${base}/streams/${videoId}`);
    if (data && data.title) {
      return {
        title: data.title,
        url: `https://www.youtube.com/watch?v=${videoId}`,
        duration: formatDuration(Number(data.duration || 0)),
        thumbnail: data.thumbnailUrl || "",
        requestedBy,
        source: "youtube",
      };
    }
  }

  // 2. Try Invidious
  for (const base of INVIDIOUS_INSTANCES) {
    const data = await fetchJsonWithTimeout(`${base}/api/v1/videos/${videoId}`);
    if (data && data.title) {
      return {
        title: data.title,
        url: `https://www.youtube.com/watch?v=${videoId}`,
        duration: formatDuration(Number(data.lengthSeconds || 0)),
        thumbnail: data.videoThumbnails?.[0]?.url || "",
        requestedBy,
        source: "youtube",
      };
    }
  }

  // 3. Try YouTube oEmbed (almost never 429s)
  const oembed = await fetchJsonWithTimeout(
    `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`
  );
  if (oembed && oembed.title) {
    return {
      title: oembed.title,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      duration: "Audio",
      thumbnail: oembed.thumbnail_url || "",
      requestedBy,
      source: "youtube",
    };
  }

  return null;
}

/**
 * Resolves a song name, YouTube link, SoundCloud link, or direct audio URL into MusicTrack[].
 */
export async function resolveMusicQuery(query: string, requestedBy: string): Promise<MusicTrack[]> {
  const trimmed = query.trim();

  // Direct audio file URL
  if (/^https?:\/\/.+\.(mp3|wav|ogg|m4a|flac|aac)(\?.*)?$/i.test(trimmed)) {
    return [
      {
        title: trimmed.split("/").pop()?.split("?")[0] || "Audio Stream",
        url: trimmed,
        duration: "Stream",
        thumbnail: "",
        requestedBy,
        source: "direct",
      },
    ];
  }

  // SoundCloud URL
  if (/^https?:\/\/(www\.|m\.)?soundcloud\.com\//i.test(trimmed)) {
    await ensureSoundCloudReady();
    const scInfo: any = await play.soundcloud(trimmed).catch(() => null);
    if (scInfo?.type === "track") {
      return [
        {
          title: scInfo.name,
          url: scInfo.url,
          duration: formatDuration(scInfo.durationInSec || 0),
          thumbnail: scInfo.thumbnail || "",
          requestedBy,
          source: "soundcloud",
        },
      ];
    }
  }

  // YouTube playlist URL
  const listMatch = trimmed.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  if (listMatch && !extractYouTubeVideoId(trimmed)) {
    try {
      const playlist = await ytSearch({ listId: listMatch[1] });
      if (playlist && playlist.videos && playlist.videos.length > 0) {
        return playlist.videos.slice(0, 50).map((v: any) => ({
          title: v.title,
          url: `https://www.youtube.com/watch?v=${v.videoId}`,
          duration: v.duration?.timestamp || "Live",
          thumbnail: v.thumbnail || "",
          requestedBy,
          source: "youtube",
        }));
      }
    } catch {
      // fall through
    }
  }

  // Direct YouTube video URL
  const videoId = extractYouTubeVideoId(trimmed);
  if (videoId) {
    try {
      const info = await ytdl.getBasicInfo(trimmed);
      const details = info.videoDetails;
      return [
        {
          title: details.title,
          url: details.video_url,
          duration: formatDuration(parseInt(details.lengthSeconds || "0", 10)),
          thumbnail: details.thumbnails?.[details.thumbnails.length - 1]?.url || "",
          requestedBy,
          source: "youtube",
        },
      ];
    } catch {
      const fallbackTrack = await getYouTubeInfoFallback(videoId, requestedBy);
      if (fallbackTrack) return [fallbackTrack];
      throw new Error("YouTube rate-limited this link. Try searching by song name instead.");
    }
  }

  // Search by song name: Piped -> Invidious -> yt-search -> SoundCloud -> JioSaavn
  const attachQuery = (list: MusicTrack[]) =>
    list.map((t) => ({ ...t, originalQuery: trimmed }));

  const pipedResults = await searchViaPiped(trimmed, requestedBy);
  if (pipedResults.length > 0) return attachQuery(pipedResults);

  const invidiousResults = await searchViaInvidious(trimmed, requestedBy);
  if (invidiousResults.length > 0) return attachQuery(invidiousResults);

  try {
    const searchRes = await ytSearch(trimmed);
    const top = searchRes?.videos?.[0];
    if (top) {
      return attachQuery([
        {
          title: top.title,
          url: top.url,
          duration: top.timestamp || "Live",
          thumbnail: top.thumbnail || "",
          requestedBy,
          source: "youtube",
        },
      ]);
    }
  } catch {
    // fall through
  }

  try {
    await ensureSoundCloudReady();
    const scTracks = await play.search(trimmed, { limit: 1, source: { soundcloud: "tracks" } });
    if (scTracks && scTracks.length > 0) {
      const t: any = scTracks[0];
      return attachQuery([
        {
          title: t.name || trimmed,
          url: t.url,
          duration: formatDuration(t.durationInSec || 0),
          thumbnail: t.thumbnail || "",
          requestedBy,
          source: "soundcloud",
        },
      ]);
    }
  } catch {
    // ignore
  }

  // JioSaavn official search fallback (320kbps full songs)
  const saavnTrack = await searchJioSaavnTrack(trimmed, requestedBy);
  if (saavnTrack) return [saavnTrack];

  return [];
}

function waitForFfmpegResource(proc: ReturnType<typeof spawn>, label: string): Promise<ReturnType<typeof createAudioResource>> {
  return new Promise((resolve, reject) => {
    let stderrBuf = "";
    let resolved = false;

    const timer = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        try { proc.kill("SIGKILL"); } catch {}
        reject(new Error(`${label}: ffmpeg timed out waiting for audio`));
      }
    }, 8000);

    proc.stderr?.on("data", (d) => {
      stderrBuf += d.toString();
    });

    proc.stdout?.once("data", (firstChunk: Buffer) => {
      if (resolved) return;
      resolved = true;
      clearTimeout(timer);
      // Prepend the first chunk back into a PassThrough-like Readable wrapper
      async function* withFirstChunk() {
        yield firstChunk;
        if (proc.stdout) {
          for await (const chunk of proc.stdout) {
            yield chunk;
          }
        }
      }
      resolve(createAudioResource(Readable.from(withFirstChunk()), { inputType: StreamType.Raw }));
    });

    proc.once("close", (code) => {
      if (!resolved) {
        resolved = true;
        clearTimeout(timer);
        reject(new Error(`${label}: ffmpeg exited (${code}) ${stderrBuf.trim()}`));
      }
    });

    proc.once("error", (err) => {
      if (!resolved) {
        resolved = true;
        clearTimeout(timer);
        reject(err);
      }
    });
  });
}

async function spawnFfmpegRawFromUrl(url: string, label = "url") {
  const controller = new AbortController();
  const connectTimer = setTimeout(() => controller.abort(), 10000);
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { "User-Agent": BROWSER_UA },
      signal: controller.signal,
    });
  } finally {
    // Only time out the initial connection; never abort the active audio stream mid-song
    clearTimeout(connectTimer);
  }
  if (!res.ok || !res.body) {
    throw new Error(`${label}: HTTP ${res.status}`);
  }
  const nodeStream = Readable.fromWeb(res.body as any);
  nodeStream.on("error", (err) => {
    logger.warn({ err, label }, "Audio fetch stream error");
  });
  return spawnFfmpegRawFromStream(nodeStream, label);
}

function spawnFfmpegRawFromStream(inputStream: Readable, label = "stream") {
  const proc = spawn(
    ffmpegPath,
    [
      "-i", "pipe:0",
      "-analyzeduration", "0",
      "-loglevel", "error",
      "-f", "s16le",
      "-ar", "48000",
      "-ac", "2",
      "pipe:1",
    ],
    { stdio: ["pipe", "pipe", "pipe"] }
  );
  inputStream.pipe(proc.stdin);
  proc.stdin?.on("error", () => {});
  return waitForFfmpegResource(proc, label);
}

async function createTrackResource(track: MusicTrack) {
  if (track.url.startsWith("jiosaavn:")) {
    const songId = track.url.slice("jiosaavn:".length);
    const detailRes = await fetch(
      `https://www.jiosaavn.com/api.php?__call=song.getDetails&cc=in&_marker=0&_format=json&pids=${encodeURIComponent(songId)}`,
      { headers: { "User-Agent": BROWSER_UA }, signal: AbortSignal.timeout(6000) }
    );
    if (detailRes.ok) {
      const detailData: any = await detailRes.json();
      const song = detailData?.[songId] || detailData?.songs?.[0];
      if (song?.encrypted_media_url) {
        const streamUrl = decryptJioSaavnUrl(song.encrypted_media_url, song["320kbps"] === "true");
        if (streamUrl) {
          return await spawnFfmpegRawFromUrl(streamUrl, "jiosaavn-id");
        }
      }
    }
  }

  if (track.source === "direct") {
    return await spawnFfmpegRawFromUrl(track.url, "direct");
  }

  if (track.source === "soundcloud" || /soundcloud\.com/i.test(track.url)) {
    await ensureSoundCloudReady();
    const scStream = await play.stream(track.url);
    return await spawnFfmpegRawFromStream(scStream.stream, "soundcloud");
  }

  const videoId = extractYouTubeVideoId(track.url);
  const errors: string[] = [];

  // 1. Try Piped audio stream URL
  if (videoId) {
    for (const base of PIPED_INSTANCES) {
      try {
        const data = await fetchJsonWithTimeout(`${base}/streams/${videoId}`);
        const audioStreams: any[] = data?.audioStreams || [];
        if (audioStreams.length > 0) {
          audioStreams.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
          const bestUrl = audioStreams[0]?.url;
          if (bestUrl) {
            const res = await spawnFfmpegRawFromUrl(bestUrl, `piped:${base}`);
            logger.info({ source: "piped", base, videoId }, "Streaming track via Piped");
            return res;
          }
        }
      } catch (e: any) {
        errors.push(e?.message || "piped failed");
      }
    }

    // 2. Try Invidious audio stream URL
    for (const base of INVIDIOUS_INSTANCES) {
      try {
        const data = await fetchJsonWithTimeout(`${base}/api/v1/videos/${videoId}`);
        const formats: any[] = (data?.adaptiveFormats || []).filter((f: any) =>
          String(f.type || "").startsWith("audio/")
        );
        if (formats.length > 0) {
          formats.sort((a, b) => Number(b.bitrate || 0) - Number(a.bitrate || 0));
          const bestUrl = formats[0]?.url;
          if (bestUrl) {
            const res = await spawnFfmpegRawFromUrl(bestUrl, `invidious:${base}`);
            logger.info({ source: "invidious", base, videoId }, "Streaming track via Invidious");
            return res;
          }
        }
      } catch (e: any) {
        errors.push(e?.message || "invidious failed");
      }
    }
  }

  // 3. Try ytdl-core piped into ffmpeg-static
  try {
    const stream = ytdl(track.url, {
      filter: "audioonly",
      quality: "highestaudio",
      highWaterMark: 1 << 25,
    });
    stream.on("error", (err) => {
      logger.error({ err, url: track.url }, "ytdl stream error");
    });
    return await spawnFfmpegRawFromStream(stream, "ytdl");
  } catch (e: any) {
    errors.push(e?.message || "ytdl failed");
  }

  // 4. Clean-query fallback: JioSaavn (320kbps) -> SoundCloud -> Audius
  const cleanSearch =
    track.originalQuery ||
    track.title
      .split("|")[0]
      .replace(/\(.*?\)|\[.*?\]/g, "")
      .trim() ||
    track.title;

  try {
    const saavnTrack = await searchJioSaavnTrack(cleanSearch, track.requestedBy);
    if (saavnTrack?.url) {
      logger.info({ source: "jiosaavn-fallback", cleanSearch, title: saavnTrack.title }, "Streaming track via JioSaavn fallback");
      return await spawnFfmpegRawFromUrl(saavnTrack.url, "jiosaavn-fallback");
    }
  } catch (e: any) {
    errors.push(e?.message || "jiosaavn fallback failed");
  }

  try {
    await ensureSoundCloudReady();
    const scTracks = await play.search(cleanSearch, { limit: 1, source: { soundcloud: "tracks" } });
    if (scTracks && scTracks.length > 0 && scTracks[0].url) {
      const scStream = await play.stream(scTracks[0].url);
      logger.info({ source: "soundcloud-fallback", cleanSearch }, "Streaming track via SoundCloud fallback");
      return await spawnFfmpegRawFromStream(scStream.stream, "soundcloud-fallback");
    }
  } catch (e: any) {
    errors.push(e?.message || "soundcloud fallback failed");
  }

  try {
    const audiusRes = await fetchJsonWithTimeout(
      `https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(cleanSearch)}`
    );
    const audiusTrack = audiusRes?.data?.[0];
    if (audiusTrack?.id) {
      logger.info({ source: "audius-fallback", cleanSearch }, "Streaming track via Audius fallback");
      return await spawnFfmpegRawFromUrl(
        `https://discoveryprovider.audius.co/v1/tracks/${audiusTrack.id}/stream`,
        "audius-fallback"
      );
    }
  } catch (e: any) {
    errors.push(e?.message || "audius fallback failed");
  }

  throw new Error(`All audio providers failed: ${errors.slice(-2).join(" | ")}`);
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
    const resource = await createTrackResource(next);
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
    if (state.textChannel && "send" in state.textChannel) {
      await state.textChannel
        .send(`⚠️ Could not stream **${next.title}** (YouTube rate-limit). Skipping...`)
        .catch(() => {});
    }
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
      debug: true,
    });

    const debugMsgs: string[] = [];
    connection.on("debug", (msg) => {
      debugMsgs.push(msg);
      if (debugMsgs.length > 10) debugMsgs.shift();
      logger.info({ guildId: guild.id, msg }, "VoiceConnection debug");
    });

    connection.on("stateChange", (oldState, newState) => {
      logger.info(
        { guildId: guild.id, from: oldState.status, to: newState.status },
        "VoiceConnection state transition"
      );
    });

    connection.on("error", (err) => {
      debugMsgs.push(`ERR: ${err.message}`);
      logger.error({ err, guildId: guild.id }, "VoiceConnection error");
    });

    await entersState(connection, VoiceConnectionStatus.Ready, 20_000).catch((err) => {
      const stuckStatus = connection.state.status;
      logger.error({ err, guildId: guild.id, status: stuckStatus, debugMsgs }, "VoiceConnection failed to reach Ready");
      connection.destroy();
      const tail = debugMsgs.slice(-3).join(" | ") || "no debug events";
      if (stuckStatus === VoiceConnectionStatus.Connecting) {
        throw new Error(
          `Voice connection stuck in '${stuckStatus}' (UDP voice traffic appears blocked by the hosting provider). Debug: ${tail}`
        );
      }
      throw new Error(
        `Could not connect to the voice channel in time (stuck in '${stuckStatus}'). Debug: ${tail}`
      );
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

    player.on("stateChange", (oldState, newState) => {
      logger.info(
        { guildId: guild.id, from: oldState.status, to: newState.status },
        "AudioPlayer state transition"
      );
    });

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
