import { Document } from "mongoose";
import { AuditLogType } from "@ghost-corp/shared";
export interface IAuditLog extends Document {
    type: AuditLogType;
    guildId?: string;
    userId?: string;
    action: string;
    details: Record<string, any>;
    createdAt: Date;
}
export declare const AuditLog: import("mongoose").Model<any, {}, {}, {}, any, any>;
export default AuditLog;
//# sourceMappingURL=AuditLog.d.ts.map