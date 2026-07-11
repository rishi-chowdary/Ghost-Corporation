import { Role } from "discord.js";
import { handleAntiNuke } from "../shield/antiNuke";

export async function handleRoleUpdate(oldRole: Role, newRole: Role) {
  await handleAntiNuke(newRole.guild, "ROLE_UPDATE", newRole.id).catch(() => {});
}

export default handleRoleUpdate;
