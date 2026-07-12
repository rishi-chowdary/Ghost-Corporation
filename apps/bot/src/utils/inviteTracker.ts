import { Client, Collection, Invite } from "discord.js";

// Map of Guild ID to a Collection of Invites (Invite Code -> Invite)
export const inviteCache = new Map<string, Collection<string, Invite>>();

/**
 * Initializes the invite cache for all guilds the bot is currently in.
 */
export async function initializeInviteCache(client: Client) {
  for (const [guildId, guild] of client.guilds.cache) {
    try {
      // Requires MANAGE_GUILD permission
      const invites = await guild.invites.fetch();
      inviteCache.set(guildId, invites);
    } catch (err) {
      console.warn(`Could not fetch invites for guild ${guild.name} (${guildId}). Missing permissions?`);
      inviteCache.set(guildId, new Collection());
    }
  }
}
