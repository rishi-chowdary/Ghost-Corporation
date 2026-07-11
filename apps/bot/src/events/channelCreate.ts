import { NonThreadGuildBasedChannel } from "discord.js";
import { handleAntiNuke } from "../shield/antiNuke";

export async function handleChannelCreate(channel: NonThreadGuildBasedChannel) {
  await handleAntiNuke(channel.guild, "CHANNEL_CREATE", channel.id).catch(() => {});
}

export default handleChannelCreate;
