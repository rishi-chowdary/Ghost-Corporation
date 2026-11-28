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
 * GET: Fetch ticket panels for a guild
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
    const panels = dbGuild?.ticketPanels || [];

    return NextResponse.json({ panels });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 });
  }
}

/**
 * POST: Create, Update, or Delete a ticket panel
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
      guildId, action, panelId, 
      panelChannelId, ticketTargetChannelId, 
      title, description, buttonLabel, panelType, dropdownPlaceholder,
      color, imageUrl, thumbnailUrl, footerText, footerIconUrl, authorName, authorIconUrl,
      mentions, managerRoleId, categories, welcomeMessage, closeBtnLabel
    } = body;

    if (!guildId) {
      return NextResponse.json({ error: "Missing guildId parameter" }, { status: 400 });
    }

    if (!action || !["create", "update", "delete"].includes(action)) {
      return NextResponse.json({ error: "Invalid action. Use create, update, or delete." }, { status: 400 });
    }

    let dbGuild = await Guild.findOne({ guildId });
    if (!dbGuild) {
      dbGuild = new Guild({ guildId });
    }

    const token = process.env.DISCORD_TOKEN;
    if (!token) {
      return NextResponse.json({ error: "Server Configuration Error: Discord Token not configured." }, { status: 500 });
    }

    let discordMessageId = "";
    
    const resolvedPanelType: "buttons" | "dropdown" = panelType === "buttons" ? "buttons" : "dropdown";

    const panelComponents =
      resolvedPanelType === "buttons"
        ? [
            {
              type: 1,
              components:
                categories && categories.length > 0
                  ? categories.slice(0, 5).map((cat: any) => ({
                      type: 2,
                      style: 1,
                      label: (cat.buttonLabel || cat.name || "Create Ticket").slice(0, 80),
                      custom_id: `create_ticket_${panelId}_${cat.id}`,
                      emoji: { name: "🎫" },
                    }))
                  : [
                      {
                        type: 2,
                        style: 1,
                        label: (buttonLabel || "Create Ticket").slice(0, 80),
                        custom_id: `create_ticket_${panelId}_default`,
                        emoji: { name: "🎫" },
                      },
                    ],
            },
          ]
        : [
            {
              type: 1,
              components: [
                {
                  type: 3,
                  custom_id: `create_ticket_select_${panelId}`,
                  placeholder: (dropdownPlaceholder || "Select a product to open a ticket...").slice(0, 150),
                  min_values: 1,
                  max_values: 1,
                  options: (categories && categories.length > 0
                    ? categories.slice(0, 25)
                    : [
                        {
                          id: "default",
                          name: "Support",
                          buttonLabel: buttonLabel || "Create Ticket",
                          description: "Open a private support ticket",
                        },
                      ]
                  ).map((cat: any) => ({
                    label: (cat.buttonLabel || cat.name || "Create Ticket").slice(0, 100),
                    value: String(cat.id),
                    ...(cat.description ? { description: String(cat.description).slice(0, 100) } : {}),
                    emoji: { name: "🛒" },
                  })),
                },
              ],
            },
          ];

    // Construct payload for Discord
    const embedPayload = {
      embeds: [
        {
          title: title || "Support Tickets",
          description: description || "Select a product or category below to open a private support ticket.",
          color: color ? parseInt(color.replace(/^#/, ''), 16) : 0x10b981,
          ...(imageUrl ? { image: { url: imageUrl } } : {}),
          ...(thumbnailUrl ? { thumbnail: { url: thumbnailUrl } } : {}),
          ...(footerText ? { footer: { text: footerText, icon_url: footerIconUrl || undefined } } : {}),
          ...(authorName ? { author: { name: authorName, icon_url: authorIconUrl || undefined } } : {}),
        }
      ],
      components: panelComponents,
    };

    if (action === "create") {
      if (!panelChannelId) return NextResponse.json({ error: "Missing panelChannelId" }, { status: 400 });
      
      const discordRes = await fetch(`https://discord.com/api/v10/channels/${panelChannelId}/messages`, {
        method: "POST",
        headers: {
          "Authorization": `Bot ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(embedPayload)
      });

      if (!discordRes.ok) {
        return NextResponse.json({ error: "Failed to post the embed panel to your Discord channel. Check bot permissions." }, { status: 400 });
      }

      const discordData = await discordRes.json();
      discordMessageId = discordData.id;

      dbGuild.ticketPanels.push({
        panelId,
        messageId: discordMessageId,
        panelChannelId,
        ticketTargetChannelId: ticketTargetChannelId || "",
        managerRoleId: managerRoleId || "",
        title: title || "Support Tickets",
        description: description || "Click the button below to open a private support ticket.",
        categories: categories || [],
        panelType: resolvedPanelType,
        dropdownPlaceholder: dropdownPlaceholder || "Select a product to open a ticket...",
        buttonLabel: buttonLabel || "Create Ticket",
        color: color || "#10b981",
        imageUrl: imageUrl || "",
        thumbnailUrl: thumbnailUrl || "",
        footerText: footerText || "",
        footerIconUrl: footerIconUrl || "",
        authorName: authorName || "",
        authorIconUrl: authorIconUrl || "",
        mentions: mentions || "",
        welcomeMessage: welcomeMessage || "",
        closeBtnLabel: closeBtnLabel || "",
      });

    } else if (action === "update") {
      const panelIndex = dbGuild.ticketPanels.findIndex((p: any) => p.panelId === panelId);
      if (panelIndex === -1) return NextResponse.json({ error: "Panel not found" }, { status: 404 });
      
      const existingPanel = dbGuild.ticketPanels[panelIndex];
      discordMessageId = existingPanel.messageId || "";

      if (discordMessageId && existingPanel.panelChannelId) {
        const discordRes = await fetch(`https://discord.com/api/v10/channels/${existingPanel.panelChannelId}/messages/${discordMessageId}`, {
          method: "PATCH",
          headers: {
            "Authorization": `Bot ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(embedPayload)
        });
        if (!discordRes.ok) {
          console.warn("Failed to update Discord message, it might have been deleted.");
        }
      }

      // Bug fix: explicitly set panelId so Mongoose required validation passes
      dbGuild.ticketPanels[panelIndex] = {
        ...existingPanel.toObject(),
        panelId,
        panelChannelId,
        ticketTargetChannelId: ticketTargetChannelId || "",
        managerRoleId: managerRoleId || "",
        title: title || "Support Tickets",
        description: description || "Click the button below to open a private support ticket.",
        categories: categories || [],
        panelType: resolvedPanelType,
        dropdownPlaceholder: dropdownPlaceholder || "Select a product to open a ticket...",
        buttonLabel: buttonLabel || "Create Ticket",
        color: color || "#10b981",
        imageUrl: imageUrl || "",
        thumbnailUrl: thumbnailUrl || "",
        footerText: footerText || "",
        footerIconUrl: footerIconUrl || "",
        authorName: authorName || "",
        authorIconUrl: authorIconUrl || "",
        mentions: mentions || "",
        welcomeMessage: welcomeMessage || "",
        closeBtnLabel: closeBtnLabel || "",
      };

    } else if (action === "delete") {
      const panelIndex = dbGuild.ticketPanels.findIndex((p: any) => p.panelId === panelId);
      if (panelIndex === -1) return NextResponse.json({ error: "Panel not found" }, { status: 404 });
      
      const existingPanel = dbGuild.ticketPanels[panelIndex];
      discordMessageId = existingPanel.messageId || "";

      if (discordMessageId && existingPanel.panelChannelId) {
        const discordRes = await fetch(`https://discord.com/api/v10/channels/${existingPanel.panelChannelId}/messages/${discordMessageId}`, {
          method: "DELETE",
          headers: {
            "Authorization": `Bot ${token}`,
          }
        });
        if (!discordRes.ok && discordRes.status !== 404) {
          console.warn("Failed to delete Discord message.");
        }
      }

      dbGuild.ticketPanels.splice(panelIndex, 1);
    }

    await dbGuild.save();
    return NextResponse.json({ message: "Success", panels: dbGuild.ticketPanels });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Internal Server Error" }, { status: 500 });
  }
}
