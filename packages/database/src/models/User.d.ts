import { Document } from "mongoose";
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
export declare const User: import("mongoose").Model<any, {}, {}, {}, any, any>;
export default User;
//# sourceMappingURL=User.d.ts.map