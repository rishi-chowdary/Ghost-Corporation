"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.mongoose = void 0;
exports.connectDatabase = connectDatabase;
exports.disconnectDatabase = disconnectDatabase;
const mongoose_1 = __importDefault(require("mongoose"));
exports.mongoose = mongoose_1.default;
const shared_1 = require("@ghost-corp/shared");
async function connectDatabase(uri) {
    try {
        mongoose_1.default.connection.on("connected", () => {
            shared_1.logger.info("MongoDB connection established successfully");
        });
        mongoose_1.default.connection.on("error", (err) => {
            shared_1.logger.error({ err }, "MongoDB connection error occurred");
        });
        mongoose_1.default.connection.on("disconnected", () => {
            shared_1.logger.warn("MongoDB connection disconnected");
        });
        const conn = await mongoose_1.default.connect(uri, {
            maxPoolSize: 20, // Enterprise ready connection pool size
        });
        return conn;
    }
    catch (error) {
        shared_1.logger.error({ error }, "Failed to connect to MongoDB server");
        throw error;
    }
}
async function disconnectDatabase() {
    await mongoose_1.default.disconnect();
    shared_1.logger.info("MongoDB disconnected successfully");
}
//# sourceMappingURL=connection.js.map