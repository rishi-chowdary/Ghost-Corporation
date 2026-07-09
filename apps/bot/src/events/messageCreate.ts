import { Message } from "discord.js";
import { handleAntiSpam } from "../shield/antiSpam";

export async function handleMessageCreate(message: Message) {
  // Send message through anti-spam filters
  const wasFiltered = await handleAntiSpam(message).catch(() => false);
  if (wasFiltered) return;
}

export default handleMessageCreate;
