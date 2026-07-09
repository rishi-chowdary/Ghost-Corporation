export type PremiumTier = "FREE" | "BRONZE" | "SILVER" | "GOLD";
export type UserRole = "USER" | "MODERATOR" | "ADMIN" | "DEVELOPER";
export type BotModule = "SHIELD" | "MODERATION" | "TICKETS" | "WELCOME" | "LOGGING" | "AUTOMATION" | "AI" | "BACKUP";
export type AuditLogType = "BOT_ACTION" | "MOD_CASE" | "SECURITY_EVENT" | "PAYMENT_EVENT" | "DASHBOARD_ACTION";
export interface GuildSettings {
    guildId: string;
    prefix: string;
    enabledModules: BotModule[];
    whitelistedUsers: string[];
    lockdownActive: boolean;
    securityLevel: "LOW" | "MEDIUM" | "HIGH" | "MILITARY";
    logsChannelId?: string;
    welcomeChannelId?: string;
    createdAt: Date;
    updatedAt: Date;
}
export interface UserSettings {
    userId: string;
    role: UserRole;
    premiumTier: PremiumTier;
    premiumExpiresAt?: Date;
    ownedGuilds: string[];
    apiKey?: string;
    createdAt: Date;
    updatedAt: Date;
}
//# sourceMappingURL=index.d.ts.map