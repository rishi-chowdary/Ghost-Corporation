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
 * GET: Fetch ticket settings for a guild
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
    const config = dbGuild?.ticketConfig || {
      enabled: false,
      panelChannelId: "",
      ticketTargetChannelId: "",
      title: "Support Tickets",
      description: "Click the button below to open a private support ticket.",
      buttonLabel: "Create Ticket",
      color: "#10b981",
      imageUrl: "",
      thumbnailUrl: "",
      footerText: "",
      footerIconUrl: "",
      authorName: "",
      authorIconUrl: "",
      mentions: "",
      managerRoleId: "",
    };

    return NextResponse.json({ config });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 });
  }
}

/**
 * POST: Update ticket settings for a guild
 */
export async function POST(req: NextRequest) {
  try {
    const session = getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDatabase();

    const body = await req.json();
    const { 
      guildId, enabled, panelChannelId, ticketTargetChannelId, 
      title, description, buttonLabel,
      color, imageUrl, thumbnailUrl, footerText, footerIconUrl, authorName, authorIconUrl,
      mentions, managerRoleId
    } = body;

    if (!guildId) {
      return NextResponse.json({ error: "Missing guildId parameter" }, { status: 400 });
    }

    let dbGuild = await Guild.findOne({ guildId });
    if (!dbGuild) {
      dbGuild = new Guild({ guildId });
    }

    // Auto-deploy/post ticket panel to Discord if enabled and panelChannelId provided
    if (enabled && panelChannelId) {
      const token = process.env.DISCORD_TOKEN;
      if (!token) {
        return NextResponse.json({ error: "Server Configuration Error: Discord Token not configured." }, { status: 500 });
      }

      const discordRes = await fetch(`https://discord.com/api/v10/channels/${panelChannelId}/messages`, {
        method: "POST",
        headers: {
          "Authorization": `Bot ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          embeds: [
            {
              title: title || "Support Tickets",
              description: description || "Click the button below to open a private support ticket.",
              color: color ? parseInt(color.replace(/^#/, ''), 16) : 0x10b981,
              ...(imageUrl ? { image: { url: imageUrl } } : {}),
              ...(thumbnailUrl ? { thumbnail: { url: thumbnailUrl } } : {}),
              ...(footerText ? { footer: { text: footerText, icon_url: footerIconUrl || undefined } } : {}),
              ...(authorName ? { author: { name: authorName, icon_url: authorIconUrl || undefined } } : {}),
            }
          ],
          components: [
            {
              type: 1,
              components: [
                {
                  type: 2,
                  style: 1, // Primary (blurple)
                  label: buttonLabel || "Create Ticket",
                  custom_id: "create_ticket",
                  emoji: {
                    name: "🎫"
                  }
                }
              ]
            }
          ]
        })
      });

      if (!discordRes.ok) {
        return NextResponse.json({
          error: "⚠️ Ticket settings saved in DB, but failed to post the embed panel to your Discord channel. " +
                 "Ensure the Panel Channel ID is correct, the bot is present in your server, and the bot has permissions to view and send messages in that channel."
        }, { status: 400 });
      }
    }

    dbGuild.ticketConfig = {
      enabled: enabled ?? false,
      panelChannelId: panelChannelId || "",
      ticketTargetChannelId: ticketTargetChannelId || "",
      title: title || "Support Tickets",
      description: description || "Click the button below to open a private support ticket.",
      buttonLabel: buttonLabel || "Create Ticket",
      color: color || "#10b981",
      imageUrl: imageUrl || "",
      thumbnailUrl: thumbnailUrl || "",
      footerText: footerText || "",
      footerIconUrl: footerIconUrl || "",
      authorName: authorName || "",
      authorIconUrl: authorIconUrl || "",
      mentions: mentions || "",
      managerRoleId: managerRoleId || "",
    };

    await dbGuild.save();
    return NextResponse.json({ message: "Ticket configuration saved and deployed successfully", config: dbGuild.ticketConfig });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 });
  }
}
