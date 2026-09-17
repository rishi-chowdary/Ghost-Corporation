import { NextRequest, NextResponse } from "next/server";
import { connectDatabase, Guild } from "@ghost-corp/database";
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
    const guildId = searchParams.get("guildId");

    if (!guildId) {
      return NextResponse.json({ error: "Missing guildId" }, { status: 400 });
    }

    const guild = await Guild.findOne({ guildId });
    if (!guild) {
      return NextResponse.json({ error: "Guild not found" }, { status: 404 });
    }

    return NextResponse.json({ 
      spamFilterConfig: guild.spamFilterConfig || {
        enabled: false,
        keywords: [],
        maxLimit: 3,
        punishment: "WARN"
      }
    });
  } catch (error) {
    console.error("GET /api/moderation error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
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
    const { guildId, spamFilterConfig } = body;

    if (!guildId) {
      return NextResponse.json({ error: "Missing guildId parameter" }, { status: 400 });
    }
    if (!spamFilterConfig) {
      return NextResponse.json({ error: "Missing spamFilterConfig parameter" }, { status: 400 });
    }

    const guild = await Guild.findOneAndUpdate(
      { guildId },
      { $set: { spamFilterConfig } },
      { new: true, upsert: true }
    );

    return NextResponse.json({ success: true, spamFilterConfig: guild.spamFilterConfig });
  } catch (error) {
    console.error("POST /api/moderation error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
