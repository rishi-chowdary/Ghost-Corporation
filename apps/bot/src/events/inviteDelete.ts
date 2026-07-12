import { Invite } from "discord.js";
import { inviteCache } from "../utils/inviteTracker";

export async function handleInviteDelete(invite: Invite) {
  if (!invite.guild) return;
  const guildInvites = inviteCache.get(invite.guild.id);
  if (guildInvites && invite.code) {
    guildInvites.delete(invite.code);
  }
}

export default handleInviteDelete;
