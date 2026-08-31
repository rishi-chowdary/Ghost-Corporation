import { Client } from "discord.js";
/**
 * Runs the check loop across all guilds with active YouTube links.
 */
export declare function checkYoutubeFeeds(client: Client): Promise<void>;
/**
 * Initializes the YouTube feed tracker interval.
 */
export declare function initYoutubeTracker(client: Client): void;
/**
 * Safely stops the polling interval (used on shutdown).
 */
export declare function stopYoutubeTracker(): void;
//# sourceMappingURL=youtubeService.d.ts.map