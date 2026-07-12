import { Invite } from "discord.js";
import { inviteCache } from "../utils/inviteTracker";

export async function handleInviteCreate(invite: Invite) {
  if (!invite.guild) return;
  const guildInvites = inviteCache.get(invite.guild.id);
  if (guildInvites && invite.code) {
    guildInvites.set(invite.code, invite);
  }
}

export default handleInviteCreate;
