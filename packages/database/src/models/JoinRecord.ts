import { Schema, model, models, Document } from "mongoose";

export interface IJoinRecord extends Document {
  guildId: string;
  userId: string;
  inviterId?: string;
  inviteCode?: string;
  createdAt: Date;
  updatedAt: Date;
}

const JoinRecordSchema = new Schema<IJoinRecord>(
  {
    guildId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    inviterId: { type: String, required: false },
    inviteCode: { type: String, required: false },
  },
  { timestamps: true }
);

// Compound index to quickly find the latest join record for a user in a specific guild
JoinRecordSchema.index({ guildId: 1, userId: 1 });

export const JoinRecord =
  models.JoinRecord || model<IJoinRecord>("JoinRecord", JoinRecordSchema);
export default JoinRecord;
