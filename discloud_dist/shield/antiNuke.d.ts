import { Guild as DiscordGuild } from "discord.js";
export type AntiNukeEvent = "CHANNEL_DELETE" | "CHANNEL_CREATE" | "CHANNEL_UPDATE" | "ROLE_DELETE" | "ROLE_CREATE" | "ROLE_UPDATE" | "MEMBER_KICK" | "MEMBER_BAN" | "BOT_ADD" | "GUILD_UPDATE";
export declare function handleAntiNuke(guild: DiscordGuild, eventType: AntiNukeEvent, targetId: string): Promise<void>;
//# sourceMappingURL=antiNuke.d.ts.map