import { GuildMember, PartialGuildMember, TextChannel } from "discord.js";
import { handleAntiNuke } from "../shield/antiNuke";
import { Guild as GuildModel, JoinRecord } from "@ghost-corp/database";
import { createBaseEmbed } from "../utils/embed";

export async function handleGuildMemberRemove(member: GuildMember | PartialGuildMember) {
  if (!member.guild) return;
  await handleAntiNuke(member.guild, "MEMBER_KICK", member.id).catch(() => {});

  // Fetch guild config for goodbye message
  try {
    const dbGuild = await GuildModel.findOne({ guildId: member.guild.id });
    if (!dbGuild || !dbGuild.goodbyeConfig || !dbGuild.goodbyeConfig.enabled) {
      return;
    }

    const config = dbGuild.goodbyeConfig;

    const embed = createBaseEmbed(dbGuild.globalEmbedColor);

    const joinRecord = await JoinRecord.findOne({ guildId: member.guild.id, userId: member.id }).sort({ createdAt: -1 });
    const inviterString = joinRecord?.inviterId ? `<@${joinRecord.inviterId}>` : "an unknown user";

    if (config.title) {
      embed.setTitle(
        config.title
          .replace(/{user}/g, member.user?.username || "Unknown")
          .replace(/{server}/g, member.guild.name)
          .replace(/{count}/g, member.guild.memberCount.toString())
          .replace(/{inviter}/g, inviterString)
      );
    }

    if (config.description) {
      embed.setDescription(
        config.description
          .replace(/{user}/g, member.toString())
          .replace(/{server}/g, member.guild.name)
          .replace(/{count}/g, member.guild.memberCount.toString())
          .replace(/{inviter}/g, inviterString)
      );
    }

    if (config.imageUrl) {
      embed.setImage(config.imageUrl);
    }

    if (config.thumbnailUrl) {
      embed.setThumbnail(config.thumbnailUrl);
    }

    if (config.withMemberCount) {
      embed.setFooter({ text: `We now have ${member.guild.memberCount} members` });
    }

    // Send to channel if configured
    if (config.channelId) {
      try {
        const channel = await member.guild.channels.fetch(config.channelId) as TextChannel;
        if (channel && channel.isTextBased()) {
          await channel.send({ content: `${member.toString()}`, embeds: [embed] });
        }
      } catch (err) {
        console.error("Failed to fetch goodbye channel or send message:", err);
      }
    }

    // Send DM to the user
    await member.send({ content: `You left **${member.guild.name}**`, embeds: [embed] }).catch(() => {
      // User might have DMs disabled or the bot might be blocked
    });
  } catch (err) {
    console.error("Failed to send goodbye message:", err);
  }
}

export default handleGuildMemberRemove;
