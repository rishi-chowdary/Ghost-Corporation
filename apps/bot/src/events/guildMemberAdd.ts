import { GuildMember } from "discord.js";
import { handleAntiRaid } from "../shield/antiRaid";

export async function handleGuildMemberAdd(member: GuildMember) {
  // Send joining member to anti-raid engine
  await handleAntiRaid(member).catch(() => {});
}

export default handleGuildMemberAdd;
