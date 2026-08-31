import { GuildMember, TextChannel } from "discord.js";
import { handleAntiRaid } from "../shield/antiRaid";
import { handleAntiNuke } from "../shield/antiNuke";
import { Guild as GuildModel, JoinRecord } from "@ghost-corp/database";
import { createBaseEmbed } from "../utils/embed";
import { inviteCache } from "../utils/inviteTracker";

export async function handleGuildMemberAdd(member: GuildMember) {
  if (member.user.bot) {
    try {
      const dbGuild = await GuildModel.findOne({ guildId: member.guild.id });
      if (dbGuild && dbGuild.shieldConfig && dbGuild.shieldConfig.antiBot) {
        const isWhitelisted = dbGuild.whitelistedBots?.includes(member.id);
        if (!isWhitelisted) {
          await member.ban({ reason: "Ghost Shield: Strict Anti-Bot Enabled (Unauthorized Bot Join Attempt)" }).catch(() => {});
          // Terminate hook early to prevent further processing
          return;
        }
      }
    } catch (err) {
      console.error("Failed strict anti-bot check:", err);
    }
    await handleAntiNuke(member.guild, "BOT_ADD", member.id).catch(() => {});
    // If the bot gets kicked by Anti-Nuke, it's handled there.
  }

  // Send joining member to anti-raid engine
  await handleAntiRaid(member).catch(() => {});

  // Track who invited the user
  let inviterId: string | undefined = undefined;
  let usedInviteCode: string | undefined = undefined;

  try {
    const cachedInvites = inviteCache.get(member.guild.id);
    // Add delay to ensure Discord's API has updated the invite uses count
    await new Promise(resolve => setTimeout(resolve, 1500));
    const newInvites = await member.guild.invites.fetch().catch(() => null);

    if (cachedInvites && newInvites) {
      let usedInvite = newInvites.find(inv => {
        const cached = cachedInvites.get(inv.code);
        if (!cached) return (inv.uses || 0) > 0;
        return (inv.uses || 0) > (cached.uses || 0);
      });

      // If the invite had a max usage limit and hit it, Discord deletes it instantly.
      // We must check if any cached invite has disappeared from the new fetched list.
      if (!usedInvite) {
        usedInvite = cachedInvites.find(cached => !newInvites.has(cached.code));
      }

      if (usedInvite) {
        inviterId = usedInvite.inviterId || usedInvite.inviter?.id;
        usedInviteCode = usedInvite.code;
      }
      
      // Update cache to latest
      inviteCache.set(member.guild.id, newInvites);
    }

    // Save record to database
    await JoinRecord.create({
      guildId: member.guild.id,
      userId: member.id,
      inviterId: inviterId,
      inviteCode: usedInviteCode,
    });
  } catch (err) {
    console.error("Failed to track invite for member join:", err);
  }

  // Assign Unverified Role if Verification Gate is enabled
  try {
    const dbGuild = await GuildModel.findOne({ guildId: member.guild.id });
    if (dbGuild && dbGuild.verificationConfig && dbGuild.verificationConfig.enabled && dbGuild.verificationConfig.unverifiedRoleId) {
      await member.roles.add(dbGuild.verificationConfig.unverifiedRoleId).catch(() => {});
    }
  } catch (err) {
    console.error("Failed to assign unverified role:", err);
  }

  // Fetch guild config for welcome message
  try {
    const dbGuild = await GuildModel.findOne({ guildId: member.guild.id });
    if (!dbGuild || !dbGuild.welcomeConfig || !dbGuild.welcomeConfig.enabled) {
      return;
    }

    const config = dbGuild.welcomeConfig;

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

    // Send to channel if configured
    if (config.channelId) {
      try {
        const channel = await member.guild.channels.fetch(config.channelId) as TextChannel;
        if (channel && channel.isTextBased()) {
          await channel.send({ content: `${member.toString()}`, embeds: [embed] });
        }
      } catch (err) {
        console.error("Failed to fetch welcome channel or send message:", err);
      }
    }
  } catch (err) {
    console.error("Failed to send welcome message:", err);
  }
}

export default handleGuildMemberAdd;
