import { Message, PartialMessage } from "discord.js";
import { handleKeywordFilter } from "../shield/keywordFilter";
import { logger } from "@ghost-corp/shared";

export async function handleMessageUpdate(_oldMessage: Message | PartialMessage, newMessage: Message | PartialMessage) {
  if (newMessage.partial) {
    try {
      await newMessage.fetch();
    } catch (err) {
      logger.error({ err }, "Could not fetch partial message on update");
      return;
    }
  }

  // 1. Keyword Spam Filter
  const wasKeywordFiltered = await handleKeywordFilter(newMessage as Message);
  if (wasKeywordFiltered) return;
}

export default handleMessageUpdate;
