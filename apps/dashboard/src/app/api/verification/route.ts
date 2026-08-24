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
      unverifiedRoleId: "",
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
    const { guildId, enabled, channelId, roleId, unverifiedRoleId, title, description, buttonLabel } = body;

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

      // If unverified role is set, lock down all channels in the background
      if (unverifiedRoleId) {
        lockdownChannels(guildId, channelId, unverifiedRoleId, token).catch(console.error);
      }
    }

    dbGuild.verificationConfig = {
      enabled: enabled ?? false,
      channelId: channelId || "",
      roleId: roleId || "",
      unverifiedRoleId: unverifiedRoleId || "",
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

/**
 * Asynchronously locks down all channels in the guild by denying ViewChannel to the unverified role,
 * except for the designated verification channel which gets ViewChannel allowed.
 */
async function lockdownChannels(guildId: string, channelId: string, unverifiedRoleId: string, token: string) {
  try {
    const res = await fetch(`https://discord.com/api/v10/guilds/${guildId}/channels`, {
      headers: { Authorization: `Bot ${token}` }
    });
    if (!res.ok) return;
    
    const channels = await res.json();
    for (const c of channels) {
      // 1024 = VIEW_CHANNEL, 2048 = SEND_MESSAGES
      const allow = c.id === channelId ? "1024" : "0";
      const deny = c.id === channelId ? "2048" : "1024";
      
      await fetch(`https://discord.com/api/v10/channels/${c.id}/permissions/${unverifiedRoleId}`, {
        method: "PUT",
        headers: { 
          Authorization: `Bot ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          type: 0, // 0 = role
          allow,
          deny
        })
      }).catch(() => {});
      
      // Delay to avoid hitting strict rate limits for channel edits
      await new Promise(r => setTimeout(r, 100));
    }
  } catch (err) {
    console.error("Failed to lockdown channels:", err);
  }
}
