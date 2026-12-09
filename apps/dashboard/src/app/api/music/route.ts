import { NextRequest, NextResponse } from "next/server";
import { connectDatabase, Guild } from "@ghost-corp/database";
import { getSession } from "@/lib/auth";
import mammoth from "mammoth";
import fs from "fs";
import path from "path";

const MAX_PLAYLIST_SIZE = 1000;

const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb+srv://ghostcorporation:ghost123@ghost-corporation.lzoeeol.mongodb.net/ghost_corp?appName=Ghost-Corporation";

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

async function ensureDatabase() {
  await connectDatabase(MONGO_URI);
}

function formatDuration(secs: number): string {
  if (!secs || !Number.isFinite(secs) || secs <= 0) return "Audio";
  const mins = Math.floor(secs / 60);
  const rem = Math.floor(secs % 60);
  return `${mins}:${rem.toString().padStart(2, "0")}`;
}

async function resolveTrackForPlaylist(query: string, addedBy: string) {
  const trimmed = query.trim();

  // Direct audio link
  if (/^https?:\/\/.+\.(mp3|wav|ogg|m4a|flac|aac)(\?.*)?$/i.test(trimmed)) {
    return {
      title: trimmed.split("/").pop()?.split("?")[0] || "Audio Stream",
      url: trimmed,
      duration: "Stream",
      thumbnail: "",
      addedBy,
    };
  }

  // YouTube link -> oEmbed
  const ytMatch = trimmed.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (ytMatch) {
    const canonicalUrl = `https://www.youtube.com/watch?v=${ytMatch[1]}`;
    const oembedRes = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`,
      { signal: AbortSignal.timeout(5000) }
    ).catch(() => null);
    if (oembedRes?.ok) {
      const data: any = await oembedRes.json();
      return {
        title: data.title || canonicalUrl,
        url: canonicalUrl,
        duration: "YouTube",
        thumbnail: data.thumbnail_url || "",
        addedBy,
      };
    }
    return {
      title: canonicalUrl,
      url: canonicalUrl,
      duration: "YouTube",
      thumbnail: "",
      addedBy,
    };
  }

  // SoundCloud link
  if (/^https?:\/\/(www\.|m\.)?soundcloud\.com\//i.test(trimmed)) {
    return {
      title: trimmed.split("/").filter(Boolean).pop() || "SoundCloud Track",
      url: trimmed,
      duration: "SoundCloud",
      thumbnail: "",
      addedBy,
    };
  }

  // Song name search -> JioSaavn
  try {
    const r = await fetch(
      `https://www.jiosaavn.com/api.php?__call=search.getResults&_format=json&_marker=0&cc=in&includeMetaTags=1&q=${encodeURIComponent(trimmed)}`,
      { headers: { "User-Agent": BROWSER_UA }, signal: AbortSignal.timeout(6000) }
    );
    if (r.ok) {
      const data: any = await r.json();
      const first = data?.results?.[0];
      if (first?.id) {
        return {
          title: String(first.song || trimmed).replace(/&quot;/g, '"').replace(/&amp;/g, "&"),
          url: `jiosaavn:${first.id}`,
          duration: formatDuration(Number(first.more_info?.duration || 0)),
          thumbnail: String(first.image || "").replace("150x150", "500x500"),
          addedBy,
        };
      }
    }
  } catch {
    // fall through
  }

  // Fallback -> Audius
  try {
    const r = await fetch(
      `https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(trimmed)}`,
      { signal: AbortSignal.timeout(6000) }
    );
    if (r.ok) {
      const data: any = await r.json();
      const t = data?.data?.[0];
      if (t?.id) {
        return {
          title: t.title || trimmed,
          url: `https://discoveryprovider.audius.co/v1/tracks/${t.id}/stream`,
          duration: formatDuration(Number(t.duration || 0)),
          thumbnail: t.artwork?.["480x480"] || "",
          addedBy,
        };
      }
    }
  } catch {
    // ignore
  }

  return null;
}

export async function GET(req: NextRequest) {
  try {
    const session = getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDatabase();
    const { searchParams } = new URL(req.url);
    const guildId = searchParams.get("guildId");
    if (!guildId) {
      return NextResponse.json({ error: "Missing guildId parameter" }, { status: 400 });
    }

    const dbGuild = await Guild.findOne({ guildId }).lean();
    return NextResponse.json({ playlists: (dbGuild as any)?.musicPlaylists || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 });
  }
}

function parseSongLines(rawText: string): string[] {
  return rawText
    .split(/\r?\n/)
    .map((line) =>
      line
        .trim()
        // Strip common list prefixes like "1. ", "1) ", "- ", "* "
        .replace(/^(?:\d+[\.\)]\s*|[-*•]\s+)/, "")
        .trim()
    )
    .filter((line) => line.length > 0);
}

export async function POST(req: NextRequest) {
  try {
    const session = getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const contentType = req.headers.get("content-type") || "";

    // Handle .txt / .docx file upload -> extract ordered song list
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file") as File | null;
      if (!file) {
        return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
      }

      const fileName = file.name.toLowerCase();
      const buffer = Buffer.from(await file.arrayBuffer());
      let rawText = "";

      if (fileName.endsWith(".txt")) {
        rawText = buffer.toString("utf-8");
      } else if (fileName.endsWith(".docx")) {
        const result = await mammoth.extractRawText({ buffer });
        rawText = result.value || "";
      } else {
        return NextResponse.json(
          { error: "Unsupported file format. Please upload a .txt or .docx file." },
          { status: 400 }
        );
      }

      const songs = parseSongLines(rawText).slice(0, MAX_PLAYLIST_SIZE);
      if (songs.length === 0) {
        return NextResponse.json(
          { error: "No song names found in the uploaded file." },
          { status: 400 }
        );
      }

      return NextResponse.json({ songs, total: songs.length });
    }

    await ensureDatabase();
    const body = await req.json();
    const { guildId, action } = body;

    if (!guildId || !action) {
      return NextResponse.json({ error: "Missing guildId or action" }, { status: 400 });
    }

    let dbGuild = await Guild.findOne({ guildId });
    if (!dbGuild) {
      dbGuild = new Guild({ guildId });
    }
    const playlists: any[] = dbGuild.musicPlaylists || [];

    if (action === "create_playlist") {
      const name = String(body.name || "").trim();
      const description = String(body.description || "").trim();
      if (!name) {
        return NextResponse.json({ error: "Playlist name is required" }, { status: 400 });
      }
      if (playlists.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
        return NextResponse.json({ error: `Playlist "${name}" already exists` }, { status: 400 });
      }
      playlists.push({
        name,
        description,
        createdBy: session.username || "dashboard",
        createdAt: new Date(),
        tracks: [],
      });
      dbGuild.musicPlaylists = playlists;
      await dbGuild.save();
      return NextResponse.json({ message: `Playlist "${name}" created!`, playlists: dbGuild.musicPlaylists });
    }

    if (action === "delete_playlist") {
      const playlistName = String(body.playlistName || "").trim();
      const idx = playlists.findIndex((p) => p.name.toLowerCase() === playlistName.toLowerCase());
      if (idx === -1) {
        return NextResponse.json({ error: "Playlist not found" }, { status: 404 });
      }
      playlists.splice(idx, 1);
      dbGuild.musicPlaylists = playlists;
      await dbGuild.save();
      return NextResponse.json({ message: `Playlist "${playlistName}" deleted.`, playlists: dbGuild.musicPlaylists });
    }

    if (action === "add_track") {
      const playlistName = String(body.playlistName || "").trim();
      const query = String(body.query || "").trim();
      if (!playlistName || !query) {
        return NextResponse.json({ error: "Playlist name and song query are required" }, { status: 400 });
      }
      const playlist = playlists.find((p) => p.name.toLowerCase() === playlistName.toLowerCase());
      if (!playlist) {
        return NextResponse.json({ error: "Playlist not found" }, { status: 404 });
      }
      if ((playlist.tracks?.length || 0) >= MAX_PLAYLIST_SIZE) {
        return NextResponse.json(
          { error: `Playlist "${playlist.name}" has reached the maximum limit of ${MAX_PLAYLIST_SIZE} songs.` },
          { status: 400 }
        );
      }

      const track = await resolveTrackForPlaylist(query, session.username || "dashboard");
      if (!track) {
        return NextResponse.json({ error: `Could not find a song matching "${query}"` }, { status: 404 });
      }

      playlist.tracks.push(track);
      dbGuild.musicPlaylists = playlists;
      await dbGuild.save();
      return NextResponse.json({ message: `Added "${track.title}" to ${playlist.name}`, playlists: dbGuild.musicPlaylists });
    }

    if (action === "bulk_add_tracks") {
      const playlistName = String(body.playlistName || "").trim();
      const queries: string[] = Array.isArray(body.queries) ? body.queries : [];
      if (!playlistName || queries.length === 0) {
        return NextResponse.json({ error: "Playlist name and song queries are required" }, { status: 400 });
      }

      const playlist = playlists.find((p) => p.name.toLowerCase() === playlistName.toLowerCase());
      if (!playlist) {
        return NextResponse.json({ error: "Playlist not found" }, { status: 404 });
      }

      const remainingSlots = Math.max(0, MAX_PLAYLIST_SIZE - (playlist.tracks?.length || 0));
      if (remainingSlots === 0) {
        return NextResponse.json(
          { error: `Playlist "${playlist.name}" is already at the ${MAX_PLAYLIST_SIZE}-song limit.` },
          { status: 400 }
        );
      }

      const batch = queries.slice(0, Math.min(20, remainingSlots));
      const addedBy = session.username || "dashboard";

      // Resolve in parallel while preserving exact array order
      const resolved = await Promise.all(
        batch.map((q) => resolveTrackForPlaylist(String(q), addedBy).catch(() => null))
      );

      let addedCount = 0;
      let failedCount = 0;
      for (const track of resolved) {
        if (track) {
          playlist.tracks.push(track);
          addedCount++;
        } else {
          failedCount++;
        }
      }

      dbGuild.musicPlaylists = playlists;
      await dbGuild.save();
      return NextResponse.json({
        message: `Added ${addedCount} song(s)${failedCount ? ` (${failedCount} not found)` : ""}.`,
        addedCount,
        failedCount,
        playlists: dbGuild.musicPlaylists,
      });
    }

    if (action === "remove_track") {
      const playlistName = String(body.playlistName || "").trim();
      const trackIndex = Number(body.trackIndex);
      const playlist = playlists.find((p) => p.name.toLowerCase() === playlistName.toLowerCase());
      if (!playlist) {
        return NextResponse.json({ error: "Playlist not found" }, { status: 404 });
      }
      if (!Number.isInteger(trackIndex) || trackIndex < 0 || trackIndex >= playlist.tracks.length) {
        return NextResponse.json({ error: "Invalid track index" }, { status: 400 });
      }
      playlist.tracks.splice(trackIndex, 1);
      dbGuild.musicPlaylists = playlists;
      await dbGuild.save();
      return NextResponse.json({ message: "Track removed.", playlists: dbGuild.musicPlaylists });
    }

    if (action === "deploy_panel") {
      const channelId = String(body.channelId || "").trim();
      const title = String(body.title || "🎵 Server Music & Playlists").trim();
      const description = String(
        body.description ||
          "Stream high-quality audio in any voice channel by song name, link, or curated server playlist."
      ).trim();

      if (!channelId) {
        return NextResponse.json({ error: "Please select a Discord channel" }, { status: 400 });
      }

      const token = process.env.DISCORD_TOKEN;
      if (!token) {
        return NextResponse.json({ error: "Discord Token not configured" }, { status: 500 });
      }

      const totalTracks = playlists.reduce((acc, p) => acc + (p.tracks?.length || 0), 0);

      const highlightedPlaylists =
        playlists.length > 0
          ? playlists
              .slice(0, 10)
              .map((p, idx) => {
                const count = p.tracks?.length || 0;
                const preview =
                  count > 0
                    ? p.tracks
                        .slice(0, 2)
                        .map((t: any) => t.title)
                        .join(" • ")
                    : "Empty playlist";
                return (
                  `### ${idx + 1}. 💿 ${p.name} \`[${count} songs]\`\n` +
                  (p.description ? `> *${p.description}*\n` : "") +
                  `> 🎵 *${preview}${count > 2 ? ` +${count - 2} more` : ""}*\n` +
                  `> ▶️ \`/playlist play ${p.name}\``
                );
              })
              .join("\n\n")
          : "> *No server playlists created yet. Admins can create them on the web dashboard or with `/playlist create`.*";

      const publicDir = path.join(process.cwd(), "public");
      const discPath = path.join(publicDir, "music-disc.png");
      const bannerPath = path.join(publicDir, "music-banner.png");
      const hasDisc = fs.existsSync(discPath);
      const hasBanner = fs.existsSync(bannerPath);

      const embedObj: any = {
        author: {
          name: "GHOST CORPORATION  •  AUDIO LOUNGE",
          ...(hasDisc ? { icon_url: "attachment://music-disc.png" } : {}),
        },
        title,
        description:
          `${description}\n\n` +
          `**📊 Library:** \`${playlists.length} Playlist(s)\` • \`${totalTracks} Total Song(s)\`\n` +
          `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
          `## ✨ Featured Server Playlists\n` +
          highlightedPlaylists.slice(0, 3200),
        color: 0x8b5cf6,
        fields: [
          {
            name: "🎶 Play Any Song",
            value: "`/play <song name or link>`\nSearch by name, YouTube, SoundCloud, or audio URL.",
            inline: true,
          },
          {
            name: "🎛️ Player Controls",
            value: "`/pause` • `/skip` • `/stop`\n`/queue` • `/nowplaying`",
            inline: true,
          },
          {
            name: "📂 Listen to Playlists",
            value: "`/playlist list` • `/playlist view <name>`\n`/playlist play <name> [shuffle]`",
            inline: false,
          },
        ],
        ...(hasDisc ? { thumbnail: { url: "attachment://music-disc.png" } } : {}),
        ...(hasBanner ? { image: { url: "attachment://music-banner.png" } } : {}),
        footer: {
          text: "GHOST CORP AUDIO  •  Join a voice channel & run /play or /playlist play",
          ...(hasDisc ? { icon_url: "attachment://music-disc.png" } : {}),
        },
        timestamp: new Date().toISOString(),
      };

      let discordRes: Response;
      if (hasDisc || hasBanner) {
        const form = new FormData();
        form.append("payload_json", JSON.stringify({ embeds: [embedObj] }));
        let fileIdx = 0;
        if (hasDisc) {
          const discBuf = fs.readFileSync(discPath);
          form.append(`files[${fileIdx++}]`, new Blob([new Uint8Array(discBuf)], { type: "image/png" }), "music-disc.png");
        }
        if (hasBanner) {
          const bannerBuf = fs.readFileSync(bannerPath);
          form.append(`files[${fileIdx++}]`, new Blob([new Uint8Array(bannerBuf)], { type: "image/png" }), "music-banner.png");
        }
        discordRes = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, {
          method: "POST",
          headers: { Authorization: `Bot ${token}` },
          body: form,
        });
      } else {
        discordRes = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, {
          method: "POST",
          headers: {
            Authorization: `Bot ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ embeds: [embedObj] }),
        });
      }

      if (!discordRes.ok) {
        const err = await discordRes.json().catch(() => ({}));
        return NextResponse.json(
          { error: err?.message || "Failed to post Music Panel to Discord channel" },
          { status: 400 }
        );
      }

      return NextResponse.json({ message: "Music Panel deployed to Discord channel!", playlists });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 });
  }
}

