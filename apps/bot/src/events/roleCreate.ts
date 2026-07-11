import { Role } from "discord.js";
import { handleAntiNuke } from "../shield/antiNuke";

export async function handleRoleCreate(role: Role) {
  await handleAntiNuke(role.guild, "ROLE_CREATE", role.id).catch(() => {});
}

export default handleRoleCreate;
