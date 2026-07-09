import http from "http";
import { Server } from "socket.io";
import { app } from "./app";
import { logger } from "@ghost-corp/shared";
import { connectDatabase, connectRedis } from "@ghost-corp/database";
import dotenv from "dotenv";
import path from "path";

// Load configuration files from parent directory, if running inside monorepo folders
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });
dotenv.config();

const PORT = process.env.PORT || 5000;
const MONGO_URI =
  process.env.MONGO_URI || "mongodb://localhost:27017/ghost_corp";
const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

io.on("connection", (socket) => {
  logger.info({ socketId: socket.id }, "Websocket client connected");

  socket.on("disconnect", () => {
    logger.info({ socketId: socket.id }, "Websocket client disconnected");
  });
});

async function start() {
  logger.info("Initializing Ghost Corporation REST and Real-time Gateway...");

  // Connect to databases
  try {
    await connectDatabase(MONGO_URI);
    connectRedis(REDIS_URL);
  } catch (error) {
    logger.warn(
      { error },
      "Database connection failed. Running API Gateway in offline/mock mode."
    );
  }

  try {
    server.listen(PORT, () => {
      logger.info(`Ghost API Gateway successfully running on port ${PORT}`);
    });
  } catch (error) {
    logger.fatal({ error }, "Critical: Failed to bind port for API Server");
    process.exit(1);
  }
}

// Graceful application shutdown handling
const shutdown = async () => {
  logger.info("Shutting down API Server...");
  server.close(() => {
    logger.info("HTTP Server gracefully terminated.");
    process.exit(0);
  });
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

start();
export { server, io };
