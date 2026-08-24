import mongoose from "mongoose";
import { logger } from "@ghost-corp/shared";

export async function connectDatabase(uri: string): Promise<typeof mongoose> {
  try {
    mongoose.connection.on("connected", () => {
      logger.info("MongoDB connection established successfully");
    });

    mongoose.connection.on("error", (err) => {
      logger.error({ err }, "MongoDB connection error occurred");
    });

    mongoose.connection.on("disconnected", () => {
      logger.warn("MongoDB connection disconnected");
    });

    mongoose.set('bufferCommands', false); // Fail fast if offline
    const conn = await mongoose.connect(uri, {
      maxPoolSize: 20, // Enterprise ready connection pool size
      serverSelectionTimeoutMS: 2000, // Fail fast in local dev if DB is offline
    });
    return conn;
  } catch (error) {
    logger.error({ error }, "Failed to connect to MongoDB server");
    throw error;
  }
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  logger.info("MongoDB disconnected successfully");
}
export { mongoose };
