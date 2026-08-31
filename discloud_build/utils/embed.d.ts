import { EmbedBuilder } from "discord.js";
import { EMOJIS } from "./emojis";
/**
 * Creates a standard embed using the server's global embed color.
 * @param globalEmbedColor The configured hex color for the server.
 * @returns An EmbedBuilder instance with the color set.
 */
export declare function createBaseEmbed(globalEmbedColor?: string): EmbedBuilder;
/**
 * Creates an animated embed with pre-formatted animated emoji headers.
 */
export declare function createAnimatedEmbed(emojiKey: keyof typeof EMOJIS, title: string, globalEmbedColor?: string): EmbedBuilder;
//# sourceMappingURL=embed.d.ts.map