import { Schema, model, models, Document } from "mongoose";
import { AuditLogType } from "@ghost-corp/shared";

export interface IAuditLog extends Document {
  type: AuditLogType;
  guildId?: string;
  userId?: string;
  action: string;
  details: Record<string, any>;
  createdAt: Date;
}

const AuditLogSchema = new Schema<IAuditLog>(
  {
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
    details: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const AuditLog =
  models.AuditLog || model<IAuditLog>("AuditLog", AuditLogSchema);
export default AuditLog;
