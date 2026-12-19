import { ChatInputCommandInteraction, EmbedBuilder, GuildMember, SlashCommandBuilder } from "discord.js";
import { BotCommand } from "../client";
import { enqueueTracks, resolveMusicQuery } from "../services/musicService";

export const playCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("play")
    .setDescription("Play a song by name or YouTube link in your voice channel")
    .addStringOption((opt) =>
      opt
        .setName("query")
        .setDescription("Song name, YouTube video link, or YouTube playlist link")
        .setRequired(true)
    ),
  async execute(interaction: ChatInputCommandInteraction) {
    if (!interaction.guild || !interaction.member) {
      await interaction.reply({ content: "❌ This command can only be used inside a server.", ephemeral: true });
      return;
    }

    const member = interaction.member as GuildMember;
    const voiceChannel = member.voice?.channel;
    if (!voiceChannel) {
      await interaction.reply({
        content: "🔊 You must be in a voice channel first to play music!",
        ephemeral: true,
      });
      return;
    }

    const query = interaction.options.getString("query", true);
    await interaction.deferReply();

    try {
      const tracks = await resolveMusicQuery(query, `<@${interaction.user.id}>`);
      if (tracks.length === 0) {
        await interaction.editReply(`❌ No results found for \`${query}\`.`);
        return;
      }

      const { startedImmediately, queueLength } = await enqueueTracks(
        interaction.guild,
        voiceChannel,
        interaction.channel,
        tracks
      );

      if (tracks.length === 1) {
        const track = tracks[0];
        const embed = new EmbedBuilder()
          .setTitle(startedImmediately ? "🎶 Starting Playback" : "✅ Added to Queue")
          .setDescription(`**[${track.title}](${track.url})**`)
          .addFields(
            { name: "Duration", value: `\`${track.duration}\``, inline: true },
            { name: "Position", value: startedImmediately ? "Now Playing" : `#${queueLength}`, inline: true }
          )
          .setColor(0x10b981)
          .setTimestamp();
        if (track.thumbnail) embed.setThumbnail(track.thumbnail);
        await interaction.editReply({ embeds: [embed] });
      } else {
        const embed = new EmbedBuilder()
          .setTitle("✅ Playlist Added to Queue")
          .setDescription(`Queued **${tracks.length}** tracks from your link.`)
          .setColor(0x10b981)
          .setTimestamp();
        await interaction.editReply({ embeds: [embed] });
      }
    } catch (err: any) {
      await interaction.editReply(
        `❌ Could not play that track: ${err?.message || "Unknown playback error"}`
      );
    }
  },
};

export default playCommand;

