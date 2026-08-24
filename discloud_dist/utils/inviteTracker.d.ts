import { Client, Collection, Invite } from "discord.js";
export declare const inviteCache: Map<string, Collection<string, Invite>>;
/**
 * Initializes the invite cache for all guilds the bot is currently in.
 */
export declare function initializeInviteCache(client: Client): Promise<void>;
//# sourceMappingURL=inviteTracker.d.ts.map