import { GuildMember, TextChannel } from "discord.js";
import { handleAntiRaid } from "../shield/antiRaid";
import { handleAntiNuke } from "../shield/antiNuke";
import { Guild as GuildModel } from "@ghost-corp/database";
import { createBaseEmbed } from "../utils/embed";

export async function handleGuildMemberAdd(member: GuildMember) {
  if (member.user.bot) {
    await handleAntiNuke(member.guild, "BOT_ADD", member.id).catch(() => {});
    // If the bot gets kicked by Anti-Nuke, it's handled there.
  }

  // Send joining member to anti-raid engine
  await handleAntiRaid(member).catch(() => {});

  // Fetch guild config for welcome message
  try {
    const dbGuild = await GuildModel.findOne({ guildId: member.guild.id });
    if (!dbGuild || !dbGuild.welcomeConfig || !dbGuild.welcomeConfig.enabled) {
      return;
    }

    const config = dbGuild.welcomeConfig;
    if (!config.channelId) return;

    const channel = member.guild.channels.cache.get(config.channelId) as TextChannel;
    if (!channel || !channel.isTextBased()) return;

    const embed = createBaseEmbed(dbGuild.globalEmbedColor);

    if (config.title) {
      embed.setTitle(
        config.title
          .replace(/{user}/g, member.user.username)
          .replace(/{server}/g, member.guild.name)
          .replace(/{count}/g, member.guild.memberCount.toString())
      );
    }

    if (config.description) {
      embed.setDescription(
        config.description
          .replace(/{user}/g, member.toString())
          .replace(/{server}/g, member.guild.name)
          .replace(/{count}/g, member.guild.memberCount.toString())
      );
    }

    if (config.imageUrl) {
      embed.setImage(config.imageUrl);
    }

    if (config.thumbnailUrl) {
      embed.setThumbnail(config.thumbnailUrl);
    }

    if (config.withMemberCount) {
      embed.setFooter({ text: `You are the ${member.guild.memberCount}th member` });
    }

    await channel.send({ content: `${member.toString()}`, embeds: [embed] }).catch(() => {});
  } catch (err) {
    console.error("Failed to send welcome message:", err);
  }
}

export default handleGuildMemberAdd;
