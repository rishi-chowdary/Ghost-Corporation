import {
  ChatInputCommandInteraction,
  EmbedBuilder,
  GuildMember,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";
import { Guild } from "@ghost-corp/database";
import { BotCommand } from "../client";
import { enqueueTracks, MusicTrack, resolveMusicQuery } from "../services/musicService";
import { sendPlaylistButtonsMenu } from "./playlistplay";

function isAdminMember(interaction: ChatInputCommandInteraction): boolean {
  const member = interaction.member as GuildMember | null;
  if (!member) return false;
  return (
    member.permissions.has(PermissionFlagsBits.Administrator) ||
    member.permissions.has(PermissionFlagsBits.ManageGuild)
  );
}

export const playlistCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("playlist")
    .setDescription("Manage (admin only) and listen to (everyone) server music playlists")
    .addSubcommand((sub) =>
      sub
        .setName("create")
        .setDescription("[Admin] Create a new server playlist")
        .addStringOption((o) => o.setName("name").setDescription("Playlist name").setRequired(true))
        .addStringOption((o) => o.setName("description").setDescription("Optional description"))
    )
    .addSubcommand((sub) =>
      sub
        .setName("add")
        .setDescription("[Admin] Search by song name or link and add it to a playlist")
        .addStringOption((o) => o.setName("playlist").setDescription("Playlist name").setRequired(true))
        .addStringOption((o) => o.setName("song").setDescription("Song name or YouTube link").setRequired(true))
    )
    .addSubcommand((sub) =>
      sub
        .setName("remove")
        .setDescription("[Admin] Remove a song from a playlist by its track number")
        .addStringOption((o) => o.setName("playlist").setDescription("Playlist name").setRequired(true))
        .addIntegerOption((o) => o.setName("index").setDescription("Track number (from /playlist view)").setRequired(true).setMinValue(1))
    )
    .addSubcommand((sub) =>
      sub
        .setName("delete")
        .setDescription("[Admin] Delete an entire server playlist")
        .addStringOption((o) => o.setName("playlist").setDescription("Playlist name").setRequired(true))
    )
    .addSubcommand((sub) =>
      sub.setName("list").setDescription("List all server playlists")
    )
    .addSubcommand((sub) =>
      sub
        .setName("view")
        .setDescription("View all songs in a server playlist")
        .addStringOption((o) => o.setName("playlist").setDescription("Playlist name").setRequired(true))
    )
    .addSubcommand((sub) =>
      sub
        .setName("play")
        .setDescription("Listen to a server playlist in your voice channel")
        .addStringOption((o) => o.setName("playlist").setDescription("Playlist name (leave blank to pick from buttons)").setRequired(false))
        .addBooleanOption((o) => o.setName("shuffle").setDescription("Shuffle the playlist before playing"))
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    if (!interaction.guild || !interaction.guildId) {
      await interaction.reply({ content: "❌ This command can only be used inside a server.", ephemeral: true });
      return;
    }

    const sub = interaction.options.getSubcommand();
    const adminSubs = ["create", "add", "remove", "delete"];

    if (adminSubs.includes(sub) && !isAdminMember(interaction)) {
      await interaction.reply({
        content: "🚫 **Access Denied** — Only server administrators can create or edit playlists. Anyone can listen with `/playlist list`, `/playlist view`, and `/playlist play`!",
        ephemeral: true,
      });
      return;
    }

    let dbGuild = await Guild.findOne({ guildId: interaction.guildId });
    if (!dbGuild) {
      dbGuild = new Guild({ guildId: interaction.guildId });
    }
    const playlists: any[] = dbGuild.musicPlaylists || [];

    if (sub === "create") {
      const name = interaction.options.getString("name", true).trim();
      const description = interaction.options.getString("description")?.trim() || "";

      if (playlists.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
        await interaction.reply({ content: `⚠️ A playlist named **${name}** already exists.`, ephemeral: true });
        return;
      }

      playlists.push({
        name,
        description,
        createdBy: interaction.user.id,
        createdAt: new Date(),
        tracks: [],
      });
      dbGuild.musicPlaylists = playlists;
      await dbGuild.save();

      await interaction.reply(`✅ Created server playlist **${name}**! Use \`/playlist add\` to add songs.`);
      return;
    }

    if (sub === "add") {
      const playlistName = interaction.options.getString("playlist", true).trim();
      const songQuery = interaction.options.getString("song", true).trim();

      const playlist = playlists.find((p) => p.name.toLowerCase() === playlistName.toLowerCase());
      if (!playlist) {
        await interaction.reply({ content: `❌ Playlist **${playlistName}** not found.`, ephemeral: true });
        return;
      }
      if ((playlist.tracks?.length || 0) >= 1000) {
        await interaction.reply({
          content: `⚠️ Playlist **${playlist.name}** has reached the maximum limit of **1000** songs.`,
          ephemeral: true,
        });
        return;
      }

      await interaction.deferReply();
      const resolved = await resolveMusicQuery(songQuery, `<@${interaction.user.id}>`);
      if (resolved.length === 0) {
        await interaction.editReply(`❌ Could not find any song matching \`${songQuery}\`.`);
        return;
      }

      const remaining = 1000 - (playlist.tracks?.length || 0);
      const toAdd = resolved.slice(0, remaining);
      for (const track of toAdd) {
        playlist.tracks.push({
          title: track.title,
          url: track.url,
          duration: track.duration,
          thumbnail: track.thumbnail,
          addedBy: interaction.user.id,
        });
      }
      await dbGuild.save();

      await interaction.editReply(
        toAdd.length === 1
          ? `✅ Added **[${toAdd[0].title}](${toAdd[0].url})** \`(${toAdd[0].duration})\` to playlist **${playlist.name}**.`
          : `✅ Added **${toAdd.length}** tracks to playlist **${playlist.name}**.`
      );
      return;
    }

    if (sub === "remove") {
      const playlistName = interaction.options.getString("playlist", true).trim();
      const index = interaction.options.getInteger("index", true);

      const playlist = playlists.find((p) => p.name.toLowerCase() === playlistName.toLowerCase());
      if (!playlist) {
        await interaction.reply({ content: `❌ Playlist **${playlistName}** not found.`, ephemeral: true });
        return;
      }
      if (index < 1 || index > playlist.tracks.length) {
        await interaction.reply({
          content: `❌ Invalid track number. Playlist **${playlist.name}** has ${playlist.tracks.length} track(s).`,
          ephemeral: true,
        });
        return;
      }

      const [removed] = playlist.tracks.splice(index - 1, 1);
      await dbGuild.save();
      await interaction.reply(`🗑️ Removed **${removed.title}** from playlist **${playlist.name}**.`);
      return;
    }

    if (sub === "delete") {
      const playlistName = interaction.options.getString("playlist", true).trim();
      const idx = playlists.findIndex((p) => p.name.toLowerCase() === playlistName.toLowerCase());
      if (idx === -1) {
        await interaction.reply({ content: `❌ Playlist **${playlistName}** not found.`, ephemeral: true });
        return;
      }
      const [deleted] = playlists.splice(idx, 1);
      dbGuild.musicPlaylists = playlists;
      await dbGuild.save();
      await interaction.reply(`🗑️ Deleted playlist **${deleted.name}**.`);
      return;
    }

    if (sub === "list") {
      if (playlists.length === 0) {
        await interaction.reply({
          content: "📭 No server playlists have been created yet. Admins can create one with `/playlist create`.",
          ephemeral: true,
        });
        return;
      }

      const embed = new EmbedBuilder()
        .setTitle("💿 Server Music Playlists")
        .setColor(0x10b981)
        .setDescription(
          playlists
            .map(
              (p, i) =>
                `**${i + 1}. ${p.name}** — \`${p.tracks?.length || 0} song(s)\`${
                  p.description ? `\n*${p.description}*` : ""
                }`
            )
            .join("\n\n")
        )
        .setFooter({ text: "Use /playlist play <name> to listen!" })
        .setTimestamp();

      await interaction.reply({ embeds: [embed] });
      return;
    }

    if (sub === "view") {
      const playlistName = interaction.options.getString("playlist", true).trim();
      const playlist = playlists.find((p) => p.name.toLowerCase() === playlistName.toLowerCase());
      if (!playlist) {
        await interaction.reply({ content: `❌ Playlist **${playlistName}** not found.`, ephemeral: true });
        return;
      }

      const trackList =
        playlist.tracks && playlist.tracks.length > 0
          ? playlist.tracks
              .slice(0, 25)
              .map((t: any, i: number) => `**${i + 1}.** [${t.title}](${t.url}) \`(${t.duration || "Unknown"})\``)
              .join("\n")
          : "*This playlist is empty.*";

      const embed = new EmbedBuilder()
        .setTitle(`💿 Playlist: ${playlist.name}`)
        .setColor(0x5865f2)
        .setDescription(
          `${playlist.description ? `*${playlist.description}*\n\n` : ""}${trackList}${
            playlist.tracks.length > 25 ? `\n*...and ${playlist.tracks.length - 25} more*` : ""
          }`
        )
        .setFooter({ text: `Total tracks: ${playlist.tracks.length}` })
        .setTimestamp();

      await interaction.reply({ embeds: [embed] });
      return;
    }

    if (sub === "play") {
      const playlistName = interaction.options.getString("playlist")?.trim();
      const shouldShuffle = interaction.options.getBoolean("shuffle") ?? false;

      if (!playlistName) {
        await sendPlaylistButtonsMenu(interaction, playlists, shouldShuffle);
        return;
      }

      const member = interaction.member as GuildMember;
      const voiceChannel = member.voice?.channel;
      if (!voiceChannel) {
        await interaction.reply({
          content: "🔊 Join a voice channel first to listen to a playlist!",
          ephemeral: true,
        });
        return;
      }

      const playlist = playlists.find((p) => p.name.toLowerCase() === playlistName.toLowerCase());

      if (!playlist) {
        await interaction.reply({ content: `❌ Playlist **${playlistName}** not found.`, ephemeral: true });
        return;
      }
      if (!playlist.tracks || playlist.tracks.length === 0) {
        await interaction.reply({ content: `ℹ️ Playlist **${playlist.name}** has no songs yet.`, ephemeral: true });
        return;
      }

      await interaction.deferReply();

      let tracksToPlay: MusicTrack[] = playlist.tracks.map((t: any) => ({
        title: t.title,
        url: t.url,
        duration: t.duration || "Unknown",
        thumbnail: t.thumbnail || "",
        requestedBy: `<@${interaction.user.id}>`,
      }));

      if (shouldShuffle) {
        for (let i = tracksToPlay.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [tracksToPlay[i], tracksToPlay[j]] = [tracksToPlay[j], tracksToPlay[i]];
        }
      }

      await enqueueTracks(interaction.guild, voiceChannel, interaction.channel, tracksToPlay);

      const embed = new EmbedBuilder()
        .setTitle("💿 Playing Server Playlist")
        .setDescription(
          `Queued **${tracksToPlay.length}** track(s) from **${playlist.name}**${shouldShuffle ? " (shuffled)" : ""}.`
        )
        .setColor(0x10b981)
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });
    }
  },
};

export default playlistCommand;

