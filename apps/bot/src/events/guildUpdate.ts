import { Guild as DiscordGuild } from "discord.js";
import { handleAntiNuke } from "../shield/antiNuke";

export async function handleGuildUpdate(_oldGuild: DiscordGuild, newGuild: DiscordGuild) {
  await handleAntiNuke(newGuild, "GUILD_UPDATE", newGuild.id).catch(() => {});
}

export default handleGuildUpdate;
