import { GuildBan } from "discord.js";
import { handleAntiNuke } from "../shield/antiNuke";

export async function handleGuildBanAdd(ban: GuildBan) {
  await handleAntiNuke(ban.guild, "MEMBER_BAN", ban.user.id).catch(() => {});
}

export default handleGuildBanAdd;
