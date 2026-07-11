import { GuildMember, PartialGuildMember } from "discord.js";
import { handleAntiNuke } from "../shield/antiNuke";

export async function handleGuildMemberRemove(member: GuildMember | PartialGuildMember) {
  if (!member.guild) return;
  await handleAntiNuke(member.guild, "MEMBER_KICK", member.id).catch(() => {});
}

export default handleGuildMemberRemove;
