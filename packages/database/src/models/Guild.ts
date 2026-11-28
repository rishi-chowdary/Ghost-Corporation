import { Schema, model, models, Document } from "mongoose";
import { BotModule } from "@ghost-corp/shared";

export interface IChannelSnapshot {
  channelId: string;
  name: string;
  type: number;
  parentId?: string;
  position: number;
  permissionOverwrites: Array<{
    id: string;
    type: number; // 0 for role, 1 for member
    allow: string; // Permission bitfield string
    deny: string;  // Permission bitfield string
  }>;
}

export interface IRoleSnapshot {
  roleId: string;
  name: string;
  color: number;
  hoist: boolean;
  permissions: string; // Permission bitfield string
  position: number;
  mentionable: boolean;
}

export interface IYoutubeFeed {
  youtubeChannelId: string;
  youtubeChannelName: string;
  discordChannelId: string;
  lastVideoId?: string;
  customTitle?: string;
  customMessage?: string;
  pingRole?: string;
}

export interface IGuild extends Document {
  guildId: string;
  prefix: string;
  enabledModules: BotModule[];
  whitelistedUsers: string[];
  whitelistedLinkUsers?: string[];
  whitelistedExeUsers?: string[];
  commandWhitelistedUsers?: string[];
  whitelistedBots?: string[];
  lockdownActive: boolean;
  securityLevel: "LOW" | "MEDIUM" | "HIGH" | "MILITARY";
  logsChannelId?: string;
  welcomeChannelId?: string;
  youtubeFeeds: IYoutubeFeed[];
  shieldConfig: {
    antiNuke: boolean;
    antiRaid: boolean;
    antiSpam: boolean;
    antiLink: boolean;
    antiInvite: boolean;
    antiBot: boolean;
  };
  antiNukeLimits: {
    channelCreateLimit: number;
    channelDeleteLimit: number;
    roleCreateLimit: number;
    roleDeleteLimit: number;
    kickLimit: number;
    banLimit: number;
    botAddLimit: number;
    windowSeconds: number;
    punishment: "STRIP_ROLES" | "KICK" | "BAN";
  };
  channelSnapshots: IChannelSnapshot[];
  roleSnapshots: IRoleSnapshot[];
  verificationConfig?: {
    enabled: boolean;
    channelId: string;
    roleId: string;
    unverifiedRoleId?: string;
    title: string;
    description: string;
    buttonLabel: string;
  };
  ticketConfig?: {
    enabled: boolean;
    panelChannelId: string;
    ticketTargetChannelId: string;
    transcriptChannelId?: string;
    transcriptDmUserId?: string;
    managerRoleId?: string;
    title: string;
    description: string;
    categories?: {
      id: string;
      name: string;
      buttonLabel: string;
      description?: string;
    }[];
    panelType?: "buttons" | "dropdown";
    dropdownPlaceholder?: string;
    buttonLabel?: string;
    color?: string;
    imageUrl?: string;
    thumbnailUrl?: string;
    footerText?: string;
    footerIconUrl?: string;
    authorName?: string;
    authorIconUrl?: string;
    mentions?: string;
  };
  ticketPanels: {
    panelId: string;
    messageId?: string;
    extraMessageIds?: string[];
    panelChannelId: string;
    ticketTargetChannelId: string;
    transcriptChannelId?: string;
    transcriptDmUserId?: string;
    managerRoleId?: string;
    title: string;
    description: string;
    categories?: {
      id: string;
      name: string;
      buttonLabel: string;
      description?: string;
    }[];
    dropdownMenus?: {
      id: string;
      placeholder: string;
      options: {
        id: string;
        name: string;
        buttonLabel: string;
        description?: string;
      }[];
    }[];
    panelType?: "buttons" | "dropdown";
    dropdownPlaceholder?: string;
    buttonLabel?: string;
    color?: string;
    imageUrl?: string;
    thumbnailUrl?: string;
    footerText?: string;
    footerIconUrl?: string;
    authorName?: string;
    authorIconUrl?: string;
    mentions?: string;
    welcomeMessage?: string;
    closeBtnLabel?: string;
  }[];
  musicPlaylists?: {
    name: string;
    description?: string;
    createdBy: string;
    createdAt: Date;
    tracks: {
      title: string;
      url: string;
      duration?: string;
      thumbnail?: string;
      addedBy: string;
    }[];
  }[];
  globalEmbedColor?: string;
  welcomeConfig?: {
    enabled: boolean;
    channelId: string;
    title: string;
    description: string;
    imageUrl?: string;
    thumbnailUrl?: string;
    withMemberCount?: boolean;
  };
  goodbyeConfig?: {
    enabled: boolean;
    channelId: string;
    title: string;
    description: string;
    imageUrl?: string;
    thumbnailUrl?: string;
    withMemberCount?: boolean;
  };
  accountAgeGate?: {

    enabled: boolean;
    minAgeDays: number;
  };
  spamFilterConfig?: {
    enabled: boolean;
    keywords: string[];
    maxLimit: number;
    punishment: "WARN" | "MUTE" | "KICK" | "BAN";
  };
  createdAt: Date;
  updatedAt: Date;
}

const ChannelSnapshotSchema = new Schema<IChannelSnapshot>({
  channelId: { type: String, required: true },
  name: { type: String, required: true },
  type: { type: Number, required: true },
  parentId: { type: String },
  position: { type: Number, required: true },
  permissionOverwrites: [
    {
      id: { type: String, required: true },
      type: { type: Number, required: true },
      allow: { type: String, required: true },
      deny: { type: String, required: true },
    },
  ],
});

const RoleSnapshotSchema = new Schema<IRoleSnapshot>({
  roleId: { type: String, required: true },
  name: { type: String, required: true },
  color: { type: Number, required: true },
  hoist: { type: Boolean, required: true },
  permissions: { type: String, required: true },
  position: { type: Number, required: true },
  mentionable: { type: Boolean, required: true },
});

const YoutubeFeedSchema = new Schema<IYoutubeFeed>({
  youtubeChannelId: { type: String, required: true },
  youtubeChannelName: { type: String, required: true },
  discordChannelId: { type: String, required: true },
  lastVideoId: { type: String },
  customTitle: { type: String },
  customMessage: { type: String },
  pingRole: { type: String },
});

const TicketCategorySchema = new Schema({
  id: { type: String, required: true },
  name: { type: String, required: true },
  buttonLabel: { type: String, required: true },
  description: { type: String, default: "" },
});

const TicketDropdownMenuSchema = new Schema({
  id: { type: String, required: true },
  placeholder: { type: String, default: "Select a product to open a ticket..." },
  options: { type: [TicketCategorySchema], default: [] },
});

const TicketPanelSchema = new Schema({
  panelId: { type: String, required: true },
  messageId: { type: String, default: "" },
  extraMessageIds: { type: [String], default: [] },
  panelChannelId: { type: String, default: "" },
  ticketTargetChannelId: { type: String, default: "" },
  transcriptChannelId: { type: String, default: "" },
  transcriptDmUserId: { type: String, default: "" },
  managerRoleId: { type: String, default: "" },
  title: { type: String, default: "Support Tickets" },
  description: { type: String, default: "Click the button below to open a private support ticket." },
  categories: { type: [TicketCategorySchema], default: [] },
  dropdownMenus: { type: [TicketDropdownMenuSchema], default: [] },
  panelType: { type: String, enum: ["buttons", "dropdown"], default: "dropdown" },
  dropdownPlaceholder: { type: String, default: "Select a product to open a ticket..." },
  buttonLabel: { type: String, default: "Create Ticket" },
  color: { type: String, default: "#5865F2" },
  imageUrl: { type: String, default: "" },
  thumbnailUrl: { type: String, default: "" },
  footerText: { type: String, default: "" },
  footerIconUrl: { type: String, default: "" },
  authorName: { type: String, default: "" },
  authorIconUrl: { type: String, default: "" },
  mentions: { type: String, default: "" },
  welcomeMessage: { type: String, default: "" },
  closeBtnLabel: { type: String, default: "" },
});

const MusicPlaylistTrackSchema = new Schema({
  title: { type: String, required: true },
  url: { type: String, required: true },
  duration: { type: String, default: "Unknown" },
  thumbnail: { type: String, default: "" },
  addedBy: { type: String, required: true },
});

const MusicPlaylistSchema = new Schema({
  name: { type: String, required: true },
  description: { type: String, default: "" },
  createdBy: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  tracks: { type: [MusicPlaylistTrackSchema], default: [] },
});

const GuildSchema = new Schema<IGuild>(
  {
    guildId: { type: String, required: true, unique: true, index: true },
    prefix: { type: String, required: true, default: "!" },
    enabledModules: {
      type: [String],
      default: ["SHIELD", "MODERATION", "WELCOME", "LOGGING"],
    },
    whitelistedUsers: { type: [String], default: [] },
    whitelistedLinkUsers: { type: [String], default: [] },
    whitelistedExeUsers: { type: [String], default: [] },
    commandWhitelistedUsers: { type: [String], default: [] },
    whitelistedBots: { type: [String], default: [] },
    lockdownActive: { type: Boolean, required: true, default: false },
    securityLevel: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH", "MILITARY"],
      required: true,
      default: "MEDIUM",
    },
    logsChannelId: { type: String },
    welcomeChannelId: { type: String },
    shieldConfig: {
      antiNuke: { type: Boolean, required: true, default: true },
      antiRaid: { type: Boolean, required: true, default: true },
      antiSpam: { type: Boolean, required: true, default: true },
      antiLink: { type: Boolean, required: true, default: true },
      antiInvite: { type: Boolean, required: true, default: true },
      antiBot: { type: Boolean, required: true, default: false },
    },
    antiNukeLimits: {
      channelCreateLimit: { type: Number, required: true, default: 3 },
      channelDeleteLimit: { type: Number, required: true, default: 3 },
      roleCreateLimit: { type: Number, required: true, default: 3 },
      roleDeleteLimit: { type: Number, required: true, default: 3 },
      kickLimit: { type: Number, required: true, default: 3 },
      banLimit: { type: Number, required: true, default: 3 },
      botAddLimit: { type: Number, required: true, default: 1 },
      windowSeconds: { type: Number, required: true, default: 10 },
      punishment: { type: String, enum: ["STRIP_ROLES", "KICK", "BAN"], required: true, default: "STRIP_ROLES" },
    },
    channelSnapshots: { type: [ChannelSnapshotSchema], default: [] },
    roleSnapshots: { type: [RoleSnapshotSchema], default: [] },
    youtubeFeeds: { type: [YoutubeFeedSchema], default: [] },
    verificationConfig: {
      enabled: { type: Boolean, default: false },
      channelId: { type: String, default: "" },
      roleId: { type: String, default: "" },
      unverifiedRoleId: { type: String, default: "" },
      title: { type: String, default: "Server Verification Required" },
      description: { type: String, default: "Click the button below to verify your account and gain access to the server." },
      buttonLabel: { type: String, default: "Verify" },
    },
    ticketConfig: {
      enabled: { type: Boolean, default: false },
      panelChannelId: { type: String, default: "" },
      ticketTargetChannelId: { type: String, default: "" },
      managerRoleId: { type: String, default: "" },
      title: { type: String, default: "Support Tickets" },
      description: { type: String, default: "Click the button below to open a private support ticket." },
      categories: { type: [TicketCategorySchema], default: [] },
      buttonLabel: { type: String, default: "Create Ticket" },
      color: { type: String, default: "#5865F2" },
      imageUrl: { type: String, default: "" },
      thumbnailUrl: { type: String, default: "" },
      footerText: { type: String, default: "" },
      footerIconUrl: { type: String, default: "" },
      authorName: { type: String, default: "" },
      authorIconUrl: { type: String, default: "" },
      mentions: { type: String, default: "" },
    },
    ticketPanels: { type: [TicketPanelSchema], default: [] },
    musicPlaylists: { type: [MusicPlaylistSchema], default: [] },
    globalEmbedColor: { type: String, default: "#5865F2" },
    welcomeConfig: {
      enabled: { type: Boolean, default: false },
      channelId: { type: String, default: "" },
      title: { type: String, default: "Welcome to {server}!" },
      description: { type: String, default: "Welcome {user}! We are glad to have you here." },
      imageUrl: { type: String, default: "" },
      thumbnailUrl: { type: String, default: "" },
      withMemberCount: { type: Boolean, default: true },
    },
    goodbyeConfig: {
      enabled: { type: Boolean, default: false },
      channelId: { type: String, default: "" },
      title: { type: String, default: "Goodbye from {server}!" },
      description: { type: String, default: "Goodbye {user}! We are sad to see you go." },
      imageUrl: { type: String, default: "" },
      thumbnailUrl: { type: String, default: "" },
      withMemberCount: { type: Boolean, default: true },
    },
    accountAgeGate: {

      enabled: { type: Boolean, default: false },
      minAgeDays: { type: Number, default: 2 },
    },
    spamFilterConfig: {
      enabled: { type: Boolean, default: false },
      keywords: { type: [String], default: [] },
      maxLimit: { type: Number, default: 3 },
      punishment: { type: String, enum: ["WARN", "MUTE", "KICK", "BAN"], default: "WARN" },
    },
  },
  { timestamps: true }
);

export const Guild =
  models.Guild || model<IGuild>("Guild", GuildSchema);
export default Guild;
