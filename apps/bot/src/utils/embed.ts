import { EmbedBuilder, ColorResolvable } from "discord.js";
import { EMOJIS } from "./emojis";

/**
 * Creates a standard embed using the server's global embed color.
 * @param globalEmbedColor The configured hex color for the server.
 * @returns An EmbedBuilder instance with the color set.
 */
export function createBaseEmbed(globalEmbedColor?: string): EmbedBuilder {
  const color: ColorResolvable = (globalEmbedColor || "#5865F2") as ColorResolvable;
  return new EmbedBuilder().setColor(color);
}

/**
 * Creates an animated embed with pre-formatted animated emoji headers.
 */
export function createAnimatedEmbed(
  emojiKey: keyof typeof EMOJIS,
  title: string,
  globalEmbedColor?: string
): EmbedBuilder {
  const emoji = EMOJIS[emojiKey] || "";
  return createBaseEmbed(globalEmbedColor)
    .setTitle(`${emoji} ${title}`)
    .setTimestamp();
}
