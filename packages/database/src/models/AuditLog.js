"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditLog = void 0;
const mongoose_1 = require("mongoose");
const AuditLogSchema = new mongoose_1.Schema({
    type: {
        type: String,
        enum: [
            "BOT_ACTION",
            "MOD_CASE",
            "SECURITY_EVENT",
            "PAYMENT_EVENT",
            "DASHBOARD_ACTION",
        ],
        required: true,
        index: true,
    },
    guildId: { type: String, index: true },
    userId: { type: String, index: true },
    action: { type: String, required: true },
    details: { type: mongoose_1.Schema.Types.Mixed, default: {} },
}, { timestamps: { createdAt: true, updatedAt: false } });
exports.AuditLog = mongoose_1.models.AuditLog || (0, mongoose_1.model)("AuditLog", AuditLogSchema);
exports.default = exports.AuditLog;
//# sourceMappingURL=AuditLog.js.map