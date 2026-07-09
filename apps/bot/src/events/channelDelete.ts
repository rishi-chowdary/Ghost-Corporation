import { handleAntiNuke } from "../shield/antiNuke";

export async function handleChannelDelete(channel: any) {
  // Ignore DM channels
  if (!channel.guild) return;

  await handleAntiNuke(channel.guild, "CHANNEL_DELETE", channel.id).catch(() => {});
}

export default handleChannelDelete;
