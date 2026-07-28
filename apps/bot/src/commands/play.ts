import {
  ChatInputCommandInteraction,
  GuildMember,
  SlashCommandBuilder,
} from "discord.js";
import { useMainPlayer, QueryType } from "discord-player";
import { Playlist } from "@ghost-corp/database";
import { BotCommand } from "../client";
import { logger } from "@ghost-corp/shared";

export const playCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("play")
    .setDescription("Play a song or custom saved playlist from YouTube, Spotify, SoundCloud, etc.")
    .addStringOption((option) =>
      option
        .setName("query")
        .setDescription("Song name, stream URL, or custom playlist name")
        .setRequired(true)
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    const player = useMainPlayer();
    if (!player) {
      await interaction.reply({
        content: "⚠️ Music system is initializing. Please try again in a moment.",
        ephemeral: true,
      });
      return;
    }

    let query = interaction.options.getString("query", true).trim();
    const member = interaction.member as GuildMember;
    const channel = member.voice.channel;

    if (!channel) {
      await interaction.reply({
        content: "⚠️ You must be in a voice channel to play music!",
        ephemeral: true,
      });
      return;
    }

    await interaction.deferReply();

    try {
      // Check if user is referencing a custom saved playlist using "playlist:<name>"
      if (query.toLowerCase().startsWith("playlist:") || query.toLowerCase().startsWith("pl:")) {
        const playlistName = query.split(":")[1]?.trim();
        if (playlistName) {
          const dbPlaylist = await Playlist.findOne({
            $or: [
              { userId: interaction.user.id, name: new RegExp(`^${playlistName}$`, "i") },
              { isPublic: true, name: new RegExp(`^${playlistName}$`, "i") },
            ],
          });

          if (!dbPlaylist || dbPlaylist.tracks.length === 0) {
            await interaction.editReply(`❌ Custom playlist \`${playlistName}\` not found or empty.`);
            return;
          }

          let addedCount = 0;
          for (const item of dbPlaylist.tracks) {
            try {
              await player.play(channel, item.url, {
                nodeOptions: {
                  metadata: {
                    channel: interaction.channel,
                    client: interaction.guild?.members.me,
                    requestedBy: interaction.user,
                  },
                  selfDeaf: true,
                  leaveOnEmpty: false,
                  leaveOnEnd: false,
                  leaveOnStop: false,
                },
              });
              addedCount++;
            } catch (err) {
              logger.warn({ err, track: item.title }, "Failed to enqueue track from playlist");
            }
          }

          await interaction.editReply(`🎶 Enqueued **${addedCount} tracks** from saved playlist **${dbPlaylist.name}**!`);
          return;
        }
      }

      // Clean and normalize YouTube URLs (convert youtu.be shortlinks to standard watch links)
      if (query.includes("youtu.be")) {
        const match = query.match(/youtu\.be\/([a-zA-Z0-9_-]+)/);
        if (match && match[1]) {
          query = `https://www.youtube.com/watch?v=${match[1]}`;
        }
      } else if (query.includes("youtube.com")) {
        query = query.replace(/\?si=[a-zA-Z0-9_-]+(&|$)/, "?");
        query = query.replace(/&si=[a-zA-Z0-9_-]+(&|$)/, "&");
        if (query.endsWith("&") || query.endsWith("?")) {
          query = query.slice(0, -1);
        }
      }


      const isUrl = query.startsWith("http://") || query.startsWith("https://");

      const searchResult = await player.search(query, {
        requestedBy: interaction.user,
        searchEngine: isUrl ? QueryType.AUTO : QueryType.YOUTUBE_SEARCH,
      });

      if (!searchResult.hasTracks()) {
        // Fallback search: try searching saved playlists first
        const dbPlaylist = await Playlist.findOne({
          $or: [
            { userId: interaction.user.id, name: new RegExp(`^${query}$`, "i") },
            { isPublic: true, name: new RegExp(`^${query}$`, "i") },
          ],
        });

        if (dbPlaylist && dbPlaylist.tracks.length > 0) {
          let addedCount = 0;
          for (const item of dbPlaylist.tracks) {
            try {
              await player.play(channel, item.url, {
                nodeOptions: {
                  metadata: {
                    channel: interaction.channel,
                    client: interaction.guild?.members.me,
                    requestedBy: interaction.user,
                  },
                  selfDeaf: true,
                  leaveOnEmpty: false,
                  leaveOnEnd: false,
                  leaveOnStop: false,
                },
              });
              addedCount++;
            } catch (err) {
              // ignore single item fail
            }
          }

          await interaction.editReply(`🎶 Enqueued **${addedCount} tracks** from custom playlist **${dbPlaylist.name}**!`);
          return;
        }

        await interaction.editReply(`❌ No results found for \`${query}\`.`);
        return;
      }

      const { track, queue } = await player.play(channel, searchResult, {
        nodeOptions: {
          metadata: {
            channel: interaction.channel,
            client: interaction.guild?.members.me,
            requestedBy: interaction.user,
          },
          selfDeaf: true,
          leaveOnEmpty: false,
          leaveOnEnd: false,
          leaveOnStop: false,
        },
      });

      const queuePosition = queue.node.getTrackPosition(track);

      if (queuePosition > 0 || queue.currentTrack !== track) {
        await interaction.editReply(`⏳ Added **${track.title}** to the queue! (Position: #${queuePosition + 1})`);
      } else {
        await interaction.editReply(`🎶 Now playing **${track.title}**!`);
      }
    } catch (err: any) {
      logger.error({ err }, "Error playing track");
      await interaction.editReply(`❌ An error occurred: ${err.message}`);
    }
  },
};

export default playCommand;
