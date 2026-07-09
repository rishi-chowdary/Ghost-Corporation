"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Guild = void 0;
const mongoose_1 = require("mongoose");
const GuildSchema = new mongoose_1.Schema({
    guildId: { type: String, required: true, unique: true, index: true },
    prefix: { type: String, required: true, default: "!" },
    enabledModules: {
        type: [String],
        default: ["SHIELD", "MODERATION", "WELCOME", "LOGGING"],
    },
    whitelistedUsers: { type: [String], default: [] },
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
}, { timestamps: true });
exports.Guild = mongoose_1.models.Guild || (0, mongoose_1.model)("Guild", GuildSchema);
exports.default = exports.Guild;
//# sourceMappingURL=Guild.js.map