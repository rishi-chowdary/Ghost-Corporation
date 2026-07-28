import { Schema, model, models, Document } from "mongoose";

export interface IPlaylistItem {
  title: string;
  url: string;
  duration?: string;
  thumbnail?: string;
  author?: string;
  addedAt: Date;
}

export interface IPlaylist extends Document {
  name: string;
  userId: string;
  guildId?: string;
  description?: string;
  isPublic: boolean;
  tracks: IPlaylistItem[];
  createdAt: Date;
  updatedAt: Date;
}

const PlaylistItemSchema = new Schema<IPlaylistItem>({
  title: { type: String, required: true },
  url: { type: String, required: true },
  duration: { type: String, default: "" },
  thumbnail: { type: String, default: "" },
  author: { type: String, default: "" },
  addedAt: { type: Date, default: Date.now },
});

const PlaylistSchema = new Schema<IPlaylist>(
  {
    name: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    guildId: { type: String, index: true },
    description: { type: String, default: "" },
    isPublic: { type: Boolean, default: false },
    tracks: { type: [PlaylistItemSchema], default: [] },
  },
  { timestamps: true }
);

// Compound index for user playlist lookup
PlaylistSchema.index({ userId: 1, name: 1 }, { unique: true });

export const Playlist =
  models.Playlist || model<IPlaylist>("Playlist", PlaylistSchema);
export default Playlist;
