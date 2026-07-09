import { Schema, model, models, Document } from "mongoose";

export interface IDashboardUser extends Document {
  username: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}

const DashboardUserSchema = new Schema<IDashboardUser>(
  {
    username: { type: String, required: true, unique: true, index: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true }
);

export const DashboardUser =
  models.DashboardUser || model<IDashboardUser>("DashboardUser", DashboardUserSchema);
export default DashboardUser;
