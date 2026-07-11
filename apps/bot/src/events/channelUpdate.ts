import { NonThreadGuildBasedChannel } from "discord.js";
import { handleAntiNuke } from "../shield/antiNuke";

export async function handleChannelUpdate(_oldChannel: NonThreadGuildBasedChannel, newChannel: NonThreadGuildBasedChannel) {
  await handleAntiNuke(newChannel.guild, "CHANNEL_UPDATE", newChannel.id).catch(() => {});
}

export default handleChannelUpdate;
