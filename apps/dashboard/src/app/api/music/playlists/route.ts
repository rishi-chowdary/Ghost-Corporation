import { NextRequest, NextResponse } from "next/server";
import { connectDatabase, Playlist } from "@ghost-corp/database";
import { getSession } from "@/lib/auth";

const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb+srv://ghostcorporation:ghost123@ghost-corporation.lzoeeol.mongodb.net/ghost_corp?appName=Ghost-Corporation";

async function ensureDatabase() {
  await connectDatabase(MONGO_URI);
}

export async function GET(req: NextRequest) {
  try {
    const session = getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDatabase();

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId") || session.username;

    const playlists = await Playlist.find({
      $or: [{ userId }, { isPublic: true }],
    }).sort({ updatedAt: -1 });

    return NextResponse.json({ playlists });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDatabase();

    const body = await req.json();
    const { action, name, description, isPublic, track, index, playlistId, userId = session.username } = body;

    if (action === "create") {
      if (!name) {
        return NextResponse.json({ error: "Playlist name is required" }, { status: 400 });
      }

      const existing = await Playlist.findOne({ userId, name: new RegExp(`^${name.trim()}$`, "i") });
      if (existing) {
        return NextResponse.json({ error: `Playlist '${name}' already exists` }, { status: 400 });
      }

      const playlist = new Playlist({
        name: name.trim(),
        userId,
        description: description || "",
        isPublic: !!isPublic,
        tracks: [],
      });

      await playlist.save();
      const playlists = await Playlist.find({ $or: [{ userId }, { isPublic: true }] }).sort({ updatedAt: -1 });
      return NextResponse.json({ message: "Playlist created successfully", playlists });
    }

    if (action === "addTrack") {
      if (!playlistId || !track || !track.title || !track.url) {
        return NextResponse.json({ error: "Missing playlistId or track parameters" }, { status: 400 });
      }

      const playlist = await Playlist.findById(playlistId);
      if (!playlist) {
        return NextResponse.json({ error: "Playlist not found" }, { status: 404 });
      }

      playlist.tracks.push({
        title: track.title,
        url: track.url,
        duration: track.duration || "",
        thumbnail: track.thumbnail || "",
        author: track.author || "",
        addedAt: new Date(),
      });

      await playlist.save();
      const playlists = await Playlist.find({ $or: [{ userId }, { isPublic: true }] }).sort({ updatedAt: -1 });
      return NextResponse.json({ message: "Track added to playlist", playlists });
    }

    if (action === "removeTrack") {
      if (!playlistId || typeof index !== "number") {
        return NextResponse.json({ error: "Missing playlistId or track index" }, { status: 400 });
      }

      const playlist = await Playlist.findById(playlistId);
      if (!playlist) {
        return NextResponse.json({ error: "Playlist not found" }, { status: 404 });
      }

      if (index < 0 || index >= playlist.tracks.length) {
        return NextResponse.json({ error: "Invalid track index" }, { status: 400 });
      }

      playlist.tracks.splice(index, 1);
      await playlist.save();

      const playlists = await Playlist.find({ $or: [{ userId }, { isPublic: true }] }).sort({ updatedAt: -1 });
      return NextResponse.json({ message: "Track removed from playlist", playlists });
    }

    if (action === "delete") {
      if (!playlistId) {
        return NextResponse.json({ error: "Missing playlistId parameter" }, { status: 400 });
      }

      await Playlist.deleteOne({ _id: playlistId });
      const playlists = await Playlist.find({ $or: [{ userId }, { isPublic: true }] }).sort({ updatedAt: -1 });
      return NextResponse.json({ message: "Playlist deleted", playlists });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 });
  }
}
