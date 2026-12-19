import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
  EmbedBuilder,
  GuildMember,
  SlashCommandBuilder,
} from "discord.js";
import { Guild } from "@ghost-corp/database";
import { BotCommand } from "../client";
import { enqueueTracks, MusicTrack } from "../services/musicService";

export function buildPlaylistButtonRows(playlists: any[], shuffle = false): ActionRowBuilder<ButtonBuilder>[] {
  const rows: ActionRowBuilder<ButtonBuilder>[] = [];
  const capped = playlists.slice(0, 25); // Discord max 5 rows x 5 buttons = 25

  for (let i = 0; i < capped.length; i += 5) {
    const chunk = capped.slice(i, i + 5);
    const row = new ActionRowBuilder<ButtonBuilder>();
    chunk.forEach((pl, offset) => {
      const idx = i + offset;
      const count = pl.tracks?.length || 0;
      row.addComponents(
        new ButtonBuilder()
          .setCustomId(`playlist_play_btn:${shuffle ? "1" : "0"}:${idx}`)
          .setLabel(`${pl.name} (${count})`.slice(0, 80))
          .setStyle(count > 0 ? ButtonStyle.Primary : ButtonStyle.Secondary)
          .setEmoji("💿")
          .setDisabled(count === 0)
      );
    });
    rows.push(row);
  }
  return rows;
}

export async function sendPlaylistButtonsMenu(
  interaction: ChatInputCommandInteraction,
  playlists: any[],
  shuffle = false
): Promise<void> {
  if (!playlists || playlists.length === 0) {
    await interaction.reply({
      content: "📭 No server playlists have been created yet.",
      ephemeral: true,
    });
    return;
  }

  const embed = new EmbedBuilder()
    .setTitle("💿 Select a Server Playlist")
    .setDescription(
      `Click any playlist button below to start playing${shuffle ? " **(shuffled)**" : ""} in your voice channel.`
    )
    .setColor(0x8b5cf6)
    .setTimestamp();

  const rows = buildPlaylistButtonRows(playlists, shuffle);
  await interaction.reply({
    embeds: [embed],
    components: rows,
    ephemeral: true,
  });
}

export async function playGuildPlaylistByIndex(
  interaction: any,
  playlistIndex: number,
  shouldShuffle = false
): Promise<void> {
  if (!interaction.guild || !interaction.guildId) return;

  const member = interaction.member as GuildMember;
  const voiceChannel = member?.voice?.channel;
  if (!voiceChannel) {
    await interaction.reply({
      content: "🔊 Join a voice channel first to listen to a playlist!",
      ephemeral: true,
    });
    return;
  }

  const dbGuild = await Guild.findOne({ guildId: interaction.guildId }).lean();
  const playlists: any[] = (dbGuild as any)?.musicPlaylists || [];
  const playlist = playlists[playlistIndex];

  if (!playlist) {
    await interaction.reply({ content: "❌ That playlist no longer exists.", ephemeral: true });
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

export const playlistPlayCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("playlistplay")
    .setDescription("Show all available server playlists as buttons and play one")
    .addBooleanOption((o) =>
      o.setName("shuffle").setDescription("Shuffle the playlist when you select it")
    ),
  async execute(interaction: ChatInputCommandInteraction) {
    if (!interaction.guildId) {
      await interaction.reply({ content: "❌ This command can only be used inside a server.", ephemeral: true });
      return;
    }

    const dbGuild = await Guild.findOne({ guildId: interaction.guildId }).lean();
    const playlists: any[] = (dbGuild as any)?.musicPlaylists || [];
    const shuffle = interaction.options.getBoolean("shuffle") ?? false;

    await sendPlaylistButtonsMenu(interaction, playlists, shuffle);
  },
};

export default playlistPlayCommand;

