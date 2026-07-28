import {
  ChatInputCommandInteraction,
  EmbedBuilder,
  GuildMember,
  SlashCommandBuilder,
} from "discord.js";
import { Playlist } from "@ghost-corp/database";
import { useMainPlayer, QueryType } from "discord-player";
import { BotCommand } from "../client";
import { logger } from "@ghost-corp/shared";

export const playlistCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("playlist")
    .setDescription("Create, manage, and play custom saved playlists")
    .addSubcommand((sub) =>
      sub
        .setName("create")
        .setDescription("Create a new empty playlist")
        .addStringOption((opt) => opt.setName("name").setDescription("Playlist name").setRequired(true))
        .addStringOption((opt) => opt.setName("description").setDescription("Playlist description").setRequired(false))
        .addBooleanOption((opt) => opt.setName("public").setDescription("Make playlist visible to everyone").setRequired(false))
    )
    .addSubcommand((sub) =>
      sub
        .setName("add")
        .setDescription("Add a song or URL to a playlist")
        .addStringOption((opt) => opt.setName("name").setDescription("Playlist name").setRequired(true))
        .addStringOption((opt) => opt.setName("query").setDescription("Song title or URL").setRequired(true))
    )
    .addSubcommand((sub) =>
      sub
        .setName("remove")
        .setDescription("Remove a track by position from a playlist")
        .addStringOption((opt) => opt.setName("name").setDescription("Playlist name").setRequired(true))
        .addIntegerOption((opt) => opt.setName("index").setDescription("Track position (1-indexed)").setRequired(true))
    )
    .addSubcommand((sub) =>
      sub
        .setName("play")
        .setDescription("Load and play a saved playlist")
        .addStringOption((opt) => opt.setName("name").setDescription("Playlist name").setRequired(true))
    )
    .addSubcommand((sub) =>
      sub
        .setName("list")
        .setDescription("List all your saved playlists and public playlists")
    )
    .addSubcommand((sub) =>
      sub
        .setName("show")
        .setDescription("View tracks inside a saved playlist")
        .addStringOption((opt) => opt.setName("name").setDescription("Playlist name").setRequired(true))
    )
    .addSubcommand((sub) =>
      sub
        .setName("delete")
        .setDescription("Delete a saved playlist")
        .addStringOption((opt) => opt.setName("name").setDescription("Playlist name").setRequired(true))
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    const subcommand = interaction.options.getSubcommand();
    const userId = interaction.user.id;

    await interaction.deferReply();

    try {
      if (subcommand === "create") {
        const name = interaction.options.getString("name", true).trim();
        const description = interaction.options.getString("description") || "";
        const isPublic = interaction.options.getBoolean("public") || false;

        const existing = await Playlist.findOne({ userId, name: new RegExp(`^${name}$`, "i") });
        if (existing) {
          await interaction.editReply(`⚠️ You already have a playlist named **${name}**.`);
          return;
        }

        const playlist = new Playlist({
          name,
          userId,
          guildId: interaction.guildId || undefined,
          description,
          isPublic,
          tracks: [],
        });

        await playlist.save();

        const embed = new EmbedBuilder()
          .setTitle("✨ Playlist Created")
          .setDescription(`Created playlist **${name}**! Use \`/playlist add name:${name} query:<song>\` to add tracks.`)
          .addFields(
            { name: "Visibility", value: isPublic ? "Public 🌐" : "Private 🔒", inline: true },
            { name: "Description", value: description || "No description provided", inline: true }
          )
          .setColor(0x10b981)
          .setTimestamp();

        await interaction.editReply({ embeds: [embed] });
        return;
      }

      if (subcommand === "add") {
        const name = interaction.options.getString("name", true).trim();
        const query = interaction.options.getString("query", true).trim();

        const playlist = await Playlist.findOne({ userId, name: new RegExp(`^${name}$`, "i") });
        if (!playlist) {
          await interaction.editReply(`❌ Playlist **${name}** not found. Create it using \`/playlist create name:${name}\`.`);
          return;
        }

        const player = useMainPlayer();
        let trackInfo = {
          title: query,
          url: query,
          duration: "",
          thumbnail: "",
          author: "",
        };

        if (player) {
          const isUrl = query.startsWith("http://") || query.startsWith("https://");
          const searchResult = await player.search(query, {
            requestedBy: interaction.user,
            searchEngine: isUrl ? QueryType.AUTO : QueryType.YOUTUBE_SEARCH,
          });

          if (searchResult.hasTracks()) {
            const t = searchResult.tracks[0];
            trackInfo = {
              title: t.title,
              url: t.url,
              duration: t.duration || "",
              thumbnail: t.thumbnail || "",
              author: t.author || "",
            };
          }
        }

        playlist.tracks.push({
          ...trackInfo,
          addedAt: new Date(),
        });

        await playlist.save();

        const embed = new EmbedBuilder()
          .setTitle("🎵 Track Added to Playlist")
          .setDescription(`Added **[${trackInfo.title}](${trackInfo.url})** to **${playlist.name}**`)
          .setColor(0x3b82f6)
          .setFooter({ text: `Total Tracks: ${playlist.tracks.length}` });

        await interaction.editReply({ embeds: [embed] });
        return;
      }

      if (subcommand === "remove") {
        const name = interaction.options.getString("name", true).trim();
        const index = interaction.options.getInteger("index", true);

        const playlist = await Playlist.findOne({ userId, name: new RegExp(`^${name}$`, "i") });
        if (!playlist) {
          await interaction.editReply(`❌ Playlist **${name}** not found.`);
          return;
        }

        if (index < 1 || index > playlist.tracks.length) {
          await interaction.editReply(`⚠️ Invalid track index \`${index}\`. Valid range: 1 to ${playlist.tracks.length}.`);
          return;
        }

        const removed = playlist.tracks.splice(index - 1, 1)[0];
        await playlist.save();

        await interaction.editReply(`🗑️ Removed **${removed.title}** from playlist **${playlist.name}**.`);
        return;
      }

      if (subcommand === "play") {
        const name = interaction.options.getString("name", true).trim();
        const member = interaction.member as GuildMember;
        const channel = member.voice.channel;

        if (!channel) {
          await interaction.editReply("⚠️ You must be in a voice channel to play a playlist!");
          return;
        }

        const playlist = await Playlist.findOne({
          $or: [
            { userId, name: new RegExp(`^${name}$`, "i") },
            { isPublic: true, name: new RegExp(`^${name}$`, "i") },
          ],
        });

        if (!playlist || playlist.tracks.length === 0) {
          await interaction.editReply(`❌ Playlist **${name}** not found or is empty.`);
          return;
        }

        const player = useMainPlayer();
        if (!player) {
          await interaction.editReply("⚠️ Music player system is not initialized.");
          return;
        }

        let enqueuedCount = 0;
        for (const track of playlist.tracks) {
          try {
            await player.play(channel, track.url, {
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
            enqueuedCount++;
          } catch (err) {
            // continue playing remaining tracks
          }
        }

        await interaction.editReply(`🎶 Enqueued **${enqueuedCount}/${playlist.tracks.length} tracks** from playlist **${playlist.name}**!`);
        return;
      }

      if (subcommand === "list") {
        const userPlaylists = await Playlist.find({ userId });
        const publicPlaylists = await Playlist.find({ isPublic: true, userId: { $ne: userId } });

        if (userPlaylists.length === 0 && publicPlaylists.length === 0) {
          await interaction.editReply("ℹ️ No saved playlists found. Create one using `/playlist create name:<name>`!");
          return;
        }

        const embed = new EmbedBuilder()
          .setTitle("📚 Saved Playlists")
          .setColor(0x8b5cf6)
          .setTimestamp();

        if (userPlaylists.length > 0) {
          embed.addFields({
            name: "Your Playlists",
            value: userPlaylists
              .map((p: any, i: number) => `**${i + 1}. ${p.name}** (${p.tracks.length} tracks) ${p.isPublic ? "🌐" : "🔒"}`)
              .join("\n"),
          });
        }

        if (publicPlaylists.length > 0) {
          embed.addFields({
            name: "Public Playlists",
            value: publicPlaylists
              .slice(0, 10)
              .map((p: any, i: number) => `**${i + 1}. ${p.name}** by <@${p.userId}> (${p.tracks.length} tracks)`)
              .join("\n"),
          });
        }

        await interaction.editReply({ embeds: [embed] });
        return;
      }

      if (subcommand === "show") {
        const name = interaction.options.getString("name", true).trim();
        const playlist = await Playlist.findOne({
          $or: [
            { userId, name: new RegExp(`^${name}$`, "i") },
            { isPublic: true, name: new RegExp(`^${name}$`, "i") },
          ],
        });

        if (!playlist) {
          await interaction.editReply(`❌ Playlist **${name}** not found.`);
          return;
        }

        const embed = new EmbedBuilder()
          .setTitle(`🎶 Playlist: ${playlist.name}`)
          .setDescription(playlist.description || "No description provided.")
          .setColor(0x3b82f6)
          .setFooter({ text: `Total Tracks: ${playlist.tracks.length} | Visibility: ${playlist.isPublic ? "Public" : "Private"}` });

        if (playlist.tracks.length === 0) {
          embed.addFields({ name: "Tracks", value: "No tracks added yet. Use `/playlist add`!" });
        } else {
          const trackList = playlist.tracks
            .slice(0, 15)
            .map((t: any, i: number) => `**${i + 1}.** [${t.title}](${t.url}) \`[${t.duration || "N/A"}]\``)
            .join("\n");


          embed.addFields({
            name: `Tracks (Showing 1-${Math.min(15, playlist.tracks.length)})`,
            value: trackList,
          });
        }

        await interaction.editReply({ embeds: [embed] });
        return;
      }

      if (subcommand === "delete") {
        const name = interaction.options.getString("name", true).trim();
        const result = await Playlist.deleteOne({ userId, name: new RegExp(`^${name}$`, "i") });

        if (result.deletedCount === 0) {
          await interaction.editReply(`❌ Playlist **${name}** not found or you are not the owner.`);
          return;
        }

        await interaction.editReply(`🗑️ Successfully deleted playlist **${name}**.`);
        return;
      }
    } catch (err: any) {
      logger.error({ err }, "Error handling playlist command");
      await interaction.editReply(`❌ An error occurred: ${err.message}`);
    }
  },
};

export default playlistCommand;
