import { NextRequest, NextResponse } from "next/server";
import { connectDatabase, Guild } from "@ghost-corp/database";
import { getSession } from "@/lib/auth";

const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb+srv://ghostcorporation:ghost123@ghost-corporation.lzoeeol.mongodb.net/ghost_corp?appName=Ghost-Corporation";

async function ensureDatabase() {
  await connectDatabase(MONGO_URI);
}

// Helper to fetch user details (username and avatar) from Discord REST API
async function fetchDiscordUser(userId: string, token: string) {
  try {
    const res = await fetch(`https://discord.com/api/v10/users/${userId}`, {
      headers: {
        Authorization: `Bot ${token}`,
      },
    });
    if (res.ok) {
      const data = await res.json();
      return {
        id: userId,
        username: data.global_name || data.username,
        avatar: data.avatar
          ? `https://cdn.discordapp.com/avatars/${userId}/${data.avatar}.png`
          : "https://cdn.discordapp.com/embed/avatars/0.png",
      };
    }
  } catch (err) {
    console.error("Failed to fetch user details from Discord:", err);
  }
  return {
    id: userId,
    username: `User ID: ${userId}`,
    avatar: "https://cdn.discordapp.com/embed/avatars/0.png",
  };
}

/**
 * GET: Fetches the three whitelists (general, link, exe) with resolved user info.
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

    const token = process.env.DISCORD_TOKEN;
    if (!token) {
      return NextResponse.json({ error: "Server missing Discord token" }, { status: 500 });
    }

    let dbGuild = await Guild.findOne({ guildId });
    if (!dbGuild) {
      dbGuild = new Guild({ guildId });
    }

    const generalList = dbGuild.whitelistedUsers || [];
    const linkList = dbGuild.whitelistedLinkUsers || [];
    const exeList = dbGuild.whitelistedExeUsers || [];
    const commandList = (dbGuild as any).commandWhitelistedUsers || [];
    const botList = (dbGuild as any).whitelistedBots || [];

    // Resolve user IDs to friendly Discord profiles
    const resolveList = (list: string[]) =>
      Promise.all(list.map((id) => fetchDiscordUser(id, token)));

    const [resolvedGeneral, resolvedLink, resolvedExe, resolvedCommand, resolvedBot] = await Promise.all([
      resolveList(generalList),
      resolveList(linkList),
      resolveList(exeList),
      resolveList(commandList),
      resolveList(botList),
    ]);

    return NextResponse.json({
      general: resolvedGeneral,
      link: resolvedLink,
      exe: resolvedExe,
      command: resolvedCommand,
      bot: resolvedBot,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 });
  }
}

/**
 * POST: Add or remove a user ID to/from a whitelist.
 */
export async function POST(req: NextRequest) {
  try {
    const session = getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDatabase();
    const body = await req.json();
    const { guildId, action, listType, userId } = body;

    if (!guildId || !action || !listType || !userId) {
      return NextResponse.json({ error: "Missing required body fields" }, { status: 400 });
    }

    const token = process.env.DISCORD_TOKEN;
    if (!token) {
      return NextResponse.json({ error: "Server missing Discord token" }, { status: 500 });
    }

    let dbGuild = await Guild.findOne({ guildId });
    if (!dbGuild) {
      dbGuild = new Guild({ guildId });
    }

    // Determine target field
    let field = "whitelistedUsers";
    if (listType === "link") field = "whitelistedLinkUsers";
    if (listType === "exe") field = "whitelistedExeUsers";
    if (listType === "command") field = "commandWhitelistedUsers";
    if (listType === "bot") field = "whitelistedBots";

    let currentList = (dbGuild as any)[field] || [];

    if (action === "add") {
      if (!currentList.includes(userId)) {
        currentList.push(userId);
      }
    } else if (action === "delete") {
      currentList = currentList.filter((id: string) => id !== userId);
    }

    (dbGuild as any)[field] = currentList;
    dbGuild.markModified(field);
    await dbGuild.save();

    // Refetch and resolve updated lists
    const generalList = dbGuild.whitelistedUsers || [];
    const linkList = dbGuild.whitelistedLinkUsers || [];
    const exeList = dbGuild.whitelistedExeUsers || [];
    const commandList = (dbGuild as any).commandWhitelistedUsers || [];
    const botList = (dbGuild as any).whitelistedBots || [];

    const resolveList = (list: string[]) =>
      Promise.all(list.map((id) => fetchDiscordUser(id, token)));

    const [resolvedGeneral, resolvedLink, resolvedExe, resolvedCommand, resolvedBot] = await Promise.all([
      resolveList(generalList),
      resolveList(linkList),
      resolveList(exeList),
      resolveList(commandList),
      resolveList(botList),
    ]);

    return NextResponse.json({
      general: resolvedGeneral,
      link: resolvedLink,
      exe: resolvedExe,
      command: resolvedCommand,
      bot: resolvedBot,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 });
  }
}
