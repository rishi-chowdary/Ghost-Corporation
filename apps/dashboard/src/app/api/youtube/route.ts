import { NextRequest, NextResponse } from "next/server";
import { connectDatabase, Guild } from "@ghost-corp/database";
import { getSession } from "@/lib/auth";

// Fallback Mongo URI if env is missing (for local dev robustness)
const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb+srv://ghostcorporation:ghost123@ghost-corporation.lzoeeol.mongodb.net/ghost_corp?appName=Ghost-Corporation";

/**
 * Ensures MongoDB connection is active
 */
async function ensureDatabase() {
  await connectDatabase(MONGO_URI);
}

/**
 * Resolves a YouTube channel URL, handle, or username into a standard UC... channel ID.
 */
async function resolveChannelId(input: string): Promise<string | null> {
  const trimmed = input.trim();
  
  if (/^UC[a-zA-Z0-9_-]{22}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    let targetUrl = trimmed;
    if (trimmed.startsWith("@")) {
      targetUrl = `https://www.youtube.com/${trimmed}`;
    }

    const url = new URL(targetUrl);
    if (!url.hostname.includes("youtube.com") && !url.hostname.includes("youtu.be")) {
      return null;
    }

    const channelMatch = url.pathname.match(/\/channel\/(UC[a-zA-Z0-9_-]{22})/);
    if (channelMatch) {
      return channelMatch[1];
    }

    const response = await fetch(targetUrl);
    if (response.ok) {
      const html = await response.text();
      const rssMatch = html.match(/channel_id=(UC[a-zA-Z0-9_-]{22})/);
      if (rssMatch) {
        return rssMatch[1];
      }
    }
  } catch (err) {
    console.error("Failed to resolve YouTube ID in Next.js API:", err);
  }
  return null;
}

/**
 * Fetches the channel's real name from its RSS feed.
 */
async function fetchChannelName(channelId: string): Promise<string> {
  try {
    const url = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;
    const response = await fetch(url);
    if (response.ok) {
      const xml = await response.text();
      const feedHeader = xml.split("<entry>")[0];
      const match = feedHeader.match(/<title>([^<]+)/);
      if (match) {
        return match[1]
          .replace(/&amp;/g, "&")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&quot;/g, '"')
          .replace(/&#039;/g, "'")
          .trim();
      }
    }
  } catch (err) {
    console.error("Failed to fetch YouTube channel name in Next.js API:", err);
  }
  return "YouTube Channel";
}

/**
 * GET: Fetch all linked YouTube feeds for a guild
 */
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

    const dbGuild = await Guild.findOne({ guildId });
    const feeds = dbGuild?.youtubeFeeds || [];
    
    return NextResponse.json({ feeds });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 });
  }
}

/**
 * POST: Add, Edit, or Delete YouTube feeds for a guild
 */
export async function POST(req: NextRequest) {
  try {
    const session = getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDatabase();
    
    const body = await req.json();
    const { action, guildId, channelLinkOrId, discordChannelId, friendlyName, youtubeChannelId, customTitle, customMessage, pingRole } = body;
    
    if (!guildId) {
      return NextResponse.json({ error: "Missing guildId parameter" }, { status: 400 });
    }

    let dbGuild = await Guild.findOne({ guildId });
    if (!dbGuild) {
      dbGuild = new Guild({ guildId });
    }

    // 1. ADD / LINK FEED
    if (action === "add") {
      if (!channelLinkOrId || !discordChannelId) {
        return NextResponse.json({ error: "Missing channelLinkOrId or discordChannelId" }, { status: 400 });
      }

      const channelId = await resolveChannelId(channelLinkOrId);
      if (!channelId) {
        return NextResponse.json({ error: "Could not resolve a valid YouTube channel from the provided link or ID" }, { status: 400 });
      }

      const alreadyExists = dbGuild.youtubeFeeds.some((f: any) => f.youtubeChannelId === channelId);
      if (alreadyExists) {
        return NextResponse.json({ error: "YouTube channel is already linked in this server" }, { status: 400 });
      }

      const resolvedName = friendlyName?.trim() || await fetchChannelName(channelId);

      dbGuild.youtubeFeeds.push({
        youtubeChannelId: channelId,
        youtubeChannelName: resolvedName,
        discordChannelId,
        customTitle: customTitle || "{video_title}",
        customMessage: customMessage || "🔔 **{channel_name}** just uploaded a new video!",
        pingRole: pingRole || "",
      });

      await dbGuild.save();
      return NextResponse.json({ message: "Feed linked successfully", feeds: dbGuild.youtubeFeeds });
    }

    // 2. EDIT / UPDATE FEED
    if (action === "update") {
      if (!youtubeChannelId) {
        return NextResponse.json({ error: "Missing youtubeChannelId parameter" }, { status: 400 });
      }

      const feed = dbGuild.youtubeFeeds.find((f: any) => f.youtubeChannelId === youtubeChannelId);
      if (!feed) {
        return NextResponse.json({ error: "Feed not found" }, { status: 404 });
      }

      if (discordChannelId !== undefined) feed.discordChannelId = discordChannelId;
      if (friendlyName !== undefined) feed.youtubeChannelName = friendlyName;
      if (customTitle !== undefined) feed.customTitle = customTitle;
      if (customMessage !== undefined) feed.customMessage = customMessage;
      if (pingRole !== undefined) feed.pingRole = pingRole;

      await dbGuild.save();
      return NextResponse.json({ message: "Feed updated successfully", feeds: dbGuild.youtubeFeeds });
    }

    // 3. DELETE / REMOVE FEED
    if (action === "delete") {
      if (!youtubeChannelId) {
        return NextResponse.json({ error: "Missing youtubeChannelId parameter" }, { status: 400 });
      }

      const initialLength = dbGuild.youtubeFeeds.length;
      dbGuild.youtubeFeeds = dbGuild.youtubeFeeds.filter((f: any) => f.youtubeChannelId !== youtubeChannelId);

      if (dbGuild.youtubeFeeds.length === initialLength) {
        return NextResponse.json({ error: "Feed not found to delete" }, { status: 404 });
      }

      await dbGuild.save();
      return NextResponse.json({ message: "Feed unlinked successfully", feeds: dbGuild.youtubeFeeds });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 });
  }
}
