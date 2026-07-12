import { Client, GatewayIntentBits } from "discord.js";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, ".env") });

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildInvites] });

client.on("ready", async () => {
  console.log(`Logged in as ${client.user?.tag}`);
  
  // Just pick the first guild
  const guild = client.guilds.cache.first();
  if (!guild) {
    console.log("Not in any guilds.");
    process.exit(0);
  }

  console.log(`Guild: ${guild.name} (${guild.id})`);
  
  try {
    const invites = await guild.invites.fetch();
    console.log(`Successfully fetched ${invites.size} invites.`);
    for (const [, inv] of invites) {
      console.log(`Invite ${inv.code}: uses=${inv.uses}, maxUses=${inv.maxUses}, inviter=${inv.inviter?.id} (${inv.inviter?.tag})`);
    }
  } catch (err) {
    console.error("Failed to fetch invites! Missing Manage Guild permission?", err);
  }

  process.exit(0);
});

client.login(process.env.DISCORD_TOKEN);
