import { Message } from "discord.js";
import { handleAntiSpam } from "../shield/antiSpam";
import { handleKeywordFilter } from "../shield/keywordFilter";

export async function handleMessageCreate(message: Message) {
  // 1. Keyword Spam Filter
  const wasKeywordFiltered = await handleKeywordFilter(message);
  if (wasKeywordFiltered) return;

  // 2. Anti-Spam filters
  const wasFiltered = await handleAntiSpam(message).catch(() => false);
  if (wasFiltered) return;
}

export default handleMessageCreate;
