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
 * GET: Fetch verification settings for a guild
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
    const config = dbGuild?.verificationConfig || {
      enabled: false,
      channelId: "",
      roleId: "",
      title: "Server Verification Required",
      description: "Click the button below to verify your account and gain access to the server.",
      buttonLabel: "Verify",
    };

    return NextResponse.json({ config });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 });
  }
}

/**
 * POST: Update verification settings for a guild
 */
export async function POST(req: NextRequest) {
  try {
    const session = getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDatabase();

    const body = await req.json();
    const { guildId, enabled, channelId, roleId, title, description, buttonLabel } = body;

    if (!guildId) {
      return NextResponse.json({ error: "Missing guildId parameter" }, { status: 400 });
    }

    let dbGuild = await Guild.findOne({ guildId });
    if (!dbGuild) {
      dbGuild = new Guild({ guildId });
    }

    // Auto-deploy/post verification panel to Discord if enabled and channelId provided
    if (enabled && channelId) {
      const token = process.env.DISCORD_TOKEN;
      if (!token) {
        return NextResponse.json({ error: "Server Configuration Error: Discord Token not configured." }, { status: 500 });
      }

      const discordRes = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, {
        method: "POST",
        headers: {
          "Authorization": `Bot ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          embeds: [
            {
              title: title || "Server Verification Required",
              description: description || "Click the button below to verify your account and gain access to the server.",
              color: 0x3b82f6,
            }
          ],
          components: [
            {
              type: 1,
              components: [
                {
                  type: 2,
                  style: 3,
                  label: buttonLabel || "Verify",
                  custom_id: "verify_user",
                  emoji: {
                    name: "✅"
                  }
                }
              ]
            }
          ]
        })
      });

      if (!discordRes.ok) {
        return NextResponse.json({
          error: "⚠️ Verification settings saved in DB, but failed to post the embed panel to your Discord channel. " +
                 "Ensure the Channel ID is correct, the bot is present in your server, and the bot has permissions to view and send messages in that channel."
        }, { status: 400 });
      }
    }

    dbGuild.verificationConfig = {
      enabled: enabled ?? false,
      channelId: channelId || "",
      roleId: roleId || "",
      title: title || "Server Verification Required",
      description: description || "Click the button below to verify your account and gain access to the server.",
      buttonLabel: buttonLabel || "Verify",
    };

    await dbGuild.save();
    return NextResponse.json({ message: "Verification configuration saved and deployed successfully", config: dbGuild.verificationConfig });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 });
  }
}
