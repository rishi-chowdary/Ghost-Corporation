import { Role } from "discord.js";
import { handleAntiNuke } from "../shield/antiNuke";

export async function handleRoleDelete(role: Role) {
  await handleAntiNuke(role.guild, "ROLE_DELETE", role.id).catch(() => {});
}

export default handleRoleDelete;
