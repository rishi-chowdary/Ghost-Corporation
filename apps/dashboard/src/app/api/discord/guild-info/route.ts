import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

/**
 * GET: Fetches the text channels and roles of a guild from the Discord API.
 */
export async function GET(req: NextRequest) {
  try {
    const session = getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { searchParams } = new URL(req.url);
    const guildId = searchParams.get("guildId");

    if (!guildId) {
      return NextResponse.json({ error: "Missing guildId parameter" }, { status: 400 });
    }

    const token = process.env.DISCORD_TOKEN;
    if (!token) {
      return NextResponse.json({ error: "Server configuration missing Discord token" }, { status: 500 });
    }

    // 1. Fetch Guild Channels
    const channelsRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/channels`, {
      headers: {
        Authorization: `Bot ${token}`,
      },
    });

    if (!channelsRes.ok) {
      const err = await channelsRes.json().catch(() => ({}));
      return NextResponse.json({ error: err?.message || "Failed to fetch guild channels from Discord" }, { status: channelsRes.status });
    }

    const rawChannels = await channelsRes.json();
    // Filter for Text Channels (type = 0)
    const textChannels = rawChannels
      .filter((c: any) => c.type === 0)
      .map((c: any) => ({
        id: c.id,
        name: c.name,
      }));

    // Filter for Voice Channels (type = 2)
    const voiceChannels = rawChannels
      .filter((c: any) => c.type === 2)
      .map((c: any) => ({
        id: c.id,
        name: c.name,
      }));

    // Filter for Category Channels (type = 4)
    const categories = rawChannels
      .filter((c: any) => c.type === 4)
      .map((c: any) => ({
        id: c.id,
        name: c.name,
      }));

    // 2. Fetch Guild Roles
    const rolesRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, {
      headers: {
        Authorization: `Bot ${token}`,
      },
    });

    if (!rolesRes.ok) {
      const err = await rolesRes.json().catch(() => ({}));
      return NextResponse.json({ error: err?.message || "Failed to fetch guild roles from Discord" }, { status: rolesRes.status });
    }

    const rawRoles = await rolesRes.json();
    // Filter out the @everyone role (it has the same ID as the guildId)
    const guildRoles = rawRoles
      .filter((r: any) => r.id !== guildId && !r.managed)
      .map((r: any) => ({
        id: r.id,
        name: r.name,
      }));

    return NextResponse.json({
      channels: textChannels,
      voiceChannels: voiceChannels,
      categories: categories,
      roles: guildRoles,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 });
  }
}
