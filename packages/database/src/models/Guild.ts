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
    channelDeleteLimit: number;
    roleDeleteLimit: number;
    kickLimit: number;
    banLimit: number;
    windowSeconds: number;
  };
  channelSnapshots: IChannelSnapshot[];
  roleSnapshots: IRoleSnapshot[];
  verificationConfig?: {
    enabled: boolean;
    channelId: string;
    roleId: string;
    title: string;
    description: string;
    buttonLabel: string;
  };
  ticketConfig?: {
    enabled: boolean;
    panelChannelId: string;
    ticketTargetChannelId: string;
    title: string;
    description: string;
    buttonLabel: string;
  };
  globalEmbedColor?: string;
  welcomeConfig?: {
    enabled: boolean;
    channelId: string;
    title: string;
    description: string;
    imageUrl: string;
    thumbnailUrl: string;
    withMemberCount: boolean;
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
      channelDeleteLimit: { type: Number, required: true, default: 3 },
      roleDeleteLimit: { type: Number, required: true, default: 3 },
      kickLimit: { type: Number, required: true, default: 3 },
      banLimit: { type: Number, required: true, default: 3 },
      windowSeconds: { type: Number, required: true, default: 10 },
    },
    channelSnapshots: { type: [ChannelSnapshotSchema], default: [] },
    roleSnapshots: { type: [RoleSnapshotSchema], default: [] },
    youtubeFeeds: { type: [YoutubeFeedSchema], default: [] },
    verificationConfig: {
      enabled: { type: Boolean, default: false },
      channelId: { type: String, default: "" },
      roleId: { type: String, default: "" },
      title: { type: String, default: "Server Verification Required" },
      description: { type: String, default: "Click the button below to verify your account and gain access to the server." },
      buttonLabel: { type: String, default: "Verify" },
    },
    ticketConfig: {
      enabled: { type: Boolean, default: false },
      panelChannelId: { type: String, default: "" },
      ticketTargetChannelId: { type: String, default: "" },
      title: { type: String, default: "Support Tickets" },
      description: { type: String, default: "Click the button below to open a private support ticket." },
      buttonLabel: { type: String, default: "Create Ticket" },
    },
    globalEmbedColor: { type: String, default: "#5865F2" },
    welcomeConfig: {
      enabled: { type: Boolean, default: false },
      channelId: { type: String, default: "" },
      title: { type: String, default: "Welcome to {server}!" },
      description: { type: String, default: "𝐇𝐞𝐲 {user} 𝐖𝐞𝐥𝐜𝐨𝐦𝐞 𝐓𝐨 {server} 𝐒𝐞𝐫𝐯𝐞𝐫!\n\n<a:emoji_5:1264284173393461349> 𝑽𝒆𝒓𝒊𝒇𝒚 𝑯𝒆𝒓𝒆 <#1295839567546552400>\n\n<a:emoji_5:1264284173393461349> 𝑪𝒉𝒂𝒕 𝑯𝒆𝒓𝒆 <#1295077107348541467>\n\n<a:emoji_5:1264284173393461349> 𝑴𝒖𝒔𝒕 𝑭𝒐𝒍𝒍𝒐𝒘 <#1295077107348541465>\n\n<a:emoji_5:1264284173393461349> 𝑭𝒐𝒓 𝑮𝒖𝒊𝒍𝒅 𝑻𝒓𝒂𝒊𝒍𝒔 <#1295077107755651100>" },
      imageUrl: { type: String, default: "" },
      thumbnailUrl: { type: String, default: "" },
      withMemberCount: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

export const Guild =
  models.Guild || model<IGuild>("Guild", GuildSchema);
export default Guild;
