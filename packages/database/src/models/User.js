"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.User = void 0;
const mongoose_1 = require("mongoose");
const UserSchema = new mongoose_1.Schema({
    userId: { type: String, required: true, unique: true, index: true },
    role: {
        type: String,
        enum: ["USER", "MODERATOR", "ADMIN", "DEVELOPER"],
        required: true,
        default: "USER",
    },
    premiumTier: {
        type: String,
        enum: ["FREE", "BRONZE", "SILVER", "GOLD"],
        required: true,
        default: "FREE",
    },
    premiumExpiresAt: { type: Date },
    ownedGuilds: { type: [String], default: [] },
    apiKey: { type: String, unique: true, sparse: true }, // sparse index allows nulls
}, { timestamps: true });
exports.User = mongoose_1.models.User || (0, mongoose_1.model)("User", UserSchema);
exports.default = exports.User;
//# sourceMappingURL=User.js.map