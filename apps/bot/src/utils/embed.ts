import { EmbedBuilder, ColorResolvable } from "discord.js";

/**
 * Creates a standard embed using the server's global embed color.
 * @param globalEmbedColor The configured hex color for the server.
 * @returns An EmbedBuilder instance with the color set.
 */
export function createBaseEmbed(globalEmbedColor?: string): EmbedBuilder {
  const color: ColorResolvable = (globalEmbedColor || "#5865F2") as ColorResolvable;
  return new EmbedBuilder().setColor(color);
}
