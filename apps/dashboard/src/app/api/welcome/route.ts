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
 * GET: Fetch welcome settings and global embed color for a guild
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
    const config = dbGuild?.welcomeConfig || {
      enabled: false,
      channelId: "",
      title: "Welcome to {server}!",
      description: "𝐇𝐞𝐲 {user} 𝐖𝐞𝐥𝐜𝐨𝐦𝐞 𝐓𝐨 {server} 𝐒𝐞𝐫𝐯𝐞𝐫!\n\n<a:emoji_5:1264284173393461349> 𝑽𝒆𝒓𝒊𝒇𝒚 𝑯𝒆𝒓𝒆 <#1295839567546552400>\n\n<a:emoji_5:1264284173393461349> 𝑪𝒉𝒂𝒕 𝑯𝒆𝒓𝒆 <#1295077107348541467>\n\n<a:emoji_5:1264284173393461349> 𝑴𝒖𝒔𝒕 𝑭𝒐𝒍𝒍𝒐𝒘 <#1295077107348541465>\n\n<a:emoji_5:1264284173393461349> 𝑭𝒐𝒓 𝑮𝒖𝒊𝒍𝒅 𝑻𝒓𝒂𝒊𝒍𝒔 <#1295077107755651100>",
      imageUrl: "",
      thumbnailUrl: "",
      withMemberCount: true,
    };
    
    const globalEmbedColor = dbGuild?.globalEmbedColor || "#5865F2";

    return NextResponse.json({ config, globalEmbedColor });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 });
  }
}

/**
 * POST: Update welcome settings and global embed color for a guild
 */
export async function POST(req: NextRequest) {
  try {
    const session = getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDatabase();

    const body = await req.json();
    const { guildId, config, globalEmbedColor } = body;

    if (!guildId) {
      return NextResponse.json({ error: "Missing guildId parameter" }, { status: 400 });
    }

    let dbGuild = await Guild.findOne({ guildId });
    if (!dbGuild) {
      dbGuild = new Guild({ guildId });
    }

    dbGuild.welcomeConfig = {
      enabled: config.enabled ?? false,
      channelId: config.channelId || "",
      title: config.title || "Welcome to {server}!",
      description: config.description || "𝐇𝐞𝐲 {user} 𝐖𝐞𝐥𝐜𝐨𝐦𝐞 𝐓𝐨 {server} 𝐒𝐞𝐫𝐯𝐞𝐫!\n\n<a:emoji_5:1264284173393461349> 𝑽𝒆𝒓𝒊𝒇𝒚 𝑯𝒆𝒓𝒆 <#1295839567546552400>\n\n<a:emoji_5:1264284173393461349> 𝑪𝒉𝒂𝒕 𝑯𝒆𝒓𝒆 <#1295077107348541467>\n\n<a:emoji_5:1264284173393461349> 𝑴𝒖𝒔𝒕 𝑭𝒐𝒍𝒍𝒐𝒘 <#1295077107348541465>\n\n<a:emoji_5:1264284173393461349> 𝑭𝒐𝒓 𝑮𝒖𝒊𝒍𝒅 𝑻𝒓𝒂𝒊𝒍𝒔 <#1295077107755651100>",
      imageUrl: config.imageUrl || "",
      thumbnailUrl: config.thumbnailUrl || "",
      withMemberCount: config.withMemberCount ?? true,
    };
    
    if (globalEmbedColor) {
      dbGuild.globalEmbedColor = globalEmbedColor;
    }

    await dbGuild.save();
    return NextResponse.json({ message: "Welcome configuration saved successfully", config: dbGuild.welcomeConfig, globalEmbedColor: dbGuild.globalEmbedColor });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 });
  }
}
