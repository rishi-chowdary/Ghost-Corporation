import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

/**
 * GET: Fetches the guilds that the bot is currently in.
 */
export async function GET(req: NextRequest) {
  try {
    const session = getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const token = process.env.DISCORD_TOKEN;
    if (!token) {
      return NextResponse.json({ error: "Server configuration missing Discord token" }, { status: 500 });
    }

    const guildsRes = await fetch(`https://discord.com/api/v10/users/@me/guilds`, {
      headers: {
        Authorization: `Bot ${token}`,
      },
    });

    if (!guildsRes.ok) {
      const err = await guildsRes.json().catch(() => ({}));
      return NextResponse.json({ error: err?.message || "Failed to fetch bot guilds from Discord" }, { status: guildsRes.status });
    }

    const rawGuilds = await guildsRes.json();
    
    // Map to a cleaner format
    const botGuilds = rawGuilds.map((g: any) => ({
      id: g.id,
      name: g.name,
      icon: g.icon,
    }));

    return NextResponse.json({
      guilds: botGuilds,
      clientId: process.env.DISCORD_CLIENT_ID,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 });
  }
}
