import { NextRequest, NextResponse } from "next/server";
import { connectDatabase, Guild } from "@ghost-corp/database";
import { getSession } from "@/lib/auth";

const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb+srv://ghostcorporation:ghost123@ghost-corporation.lzoeeol.mongodb.net/ghost_corp?appName=Ghost-Corporation";

async function ensureDatabase() {
  await connectDatabase(MONGO_URI);
}

/**
 * GET: Fetch shield settings for a guild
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
    if (!dbGuild) {
      return NextResponse.json({ error: "Guild not found" }, { status: 404 });
    }

    return NextResponse.json({ 
      config: dbGuild.shieldConfig,
      limits: dbGuild.antiNukeLimits,
      securityLevel: dbGuild.securityLevel
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 });
  }
}

/**
 * POST: Update shield settings for a guild
 */
export async function POST(req: NextRequest) {
  try {
    const session = getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDatabase();

    const body = await req.json();
    const { guildId, securityLevel, config, limits } = body;

    if (!guildId) {
      return NextResponse.json({ error: "Missing guildId parameter" }, { status: 400 });
    }

    let dbGuild = await Guild.findOne({ guildId });
    if (!dbGuild) {
      dbGuild = new Guild({ guildId });
    }

    if (securityLevel) {
      dbGuild.securityLevel = securityLevel;
    }
    
    if (config) {
      dbGuild.shieldConfig = {
        ...dbGuild.shieldConfig,
        ...config
      };
    }

    if (limits) {
      dbGuild.antiNukeLimits = {
        ...dbGuild.antiNukeLimits,
        ...limits
      };
    }

    await dbGuild.save();
    
    return NextResponse.json({ 
      message: "Shield configuration saved successfully", 
      config: dbGuild.shieldConfig,
      limits: dbGuild.antiNukeLimits,
      securityLevel: dbGuild.securityLevel
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 });
  }
}
