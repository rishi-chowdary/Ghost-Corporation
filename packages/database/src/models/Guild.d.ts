import { Document } from "mongoose";
import { BotModule } from "@ghost-corp/shared";
export interface IGuild extends Document {
    guildId: string;
    prefix: string;
    enabledModules: BotModule[];
    whitelistedUsers: string[];
    lockdownActive: boolean;
    securityLevel: "LOW" | "MEDIUM" | "HIGH" | "MILITARY";
    logsChannelId?: string;
    welcomeChannelId?: string;
    shieldConfig: {
        antiNuke: boolean;
        antiRaid: boolean;
        antiSpam: boolean;
        antiLink: boolean;
        antiInvite: boolean;
        antiBot: boolean;
    };
    createdAt: Date;
    updatedAt: Date;
}
export declare const Guild: import("mongoose").Model<any, {}, {}, {}, any, any>;
export default Guild;
//# sourceMappingURL=Guild.d.ts.map