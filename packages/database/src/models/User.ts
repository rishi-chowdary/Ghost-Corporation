import { Schema, model, models, Document } from "mongoose";
import { UserRole, PremiumTier } from "@ghost-corp/shared";

export interface IUser extends Document {
  userId: string;
  role: UserRole;
  premiumTier: PremiumTier;
  premiumExpiresAt?: Date;
  ownedGuilds: string[];
  apiKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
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
  },
  { timestamps: true }
);

export const User =
  models.User || model<IUser>("User", UserSchema);
export default User;
