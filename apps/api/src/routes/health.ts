import { Router } from "express";
import mongoose from "mongoose";
import { getRedisClient } from "@ghost-corp/database";

const router = Router();

router.get("/", async (_req, res) => {
  let mongoStatus = "disconnected";
  let redisStatus = "disconnected";
  let isHealthy = true;

  // MongoDB connection state check
  try {
    const state = mongoose.connection.readyState;
    // 0: disconnected, 1: connected, 2: connecting, 3: disconnecting
    if (state === 1) {
      mongoStatus = "connected";
    } else if (state === 2) {
      mongoStatus = "connecting";
      isHealthy = false;
    } else {
      isHealthy = false;
    }
  } catch {
    mongoStatus = "error";
    isHealthy = false;
  }

  // Redis status check
  try {
    const client = getRedisClient();
    redisStatus = client.status;
    if (redisStatus !== "ready") {
      isHealthy = false;
    }
  } catch {
    redisStatus = "error";
    isHealthy = false;
  }

  const response = {
    status: isHealthy ? "healthy" : "unhealthy",
    timestamp: new Date().toISOString(),
    services: {
      mongodb: mongoStatus,
      redis: redisStatus,
    },
  };

  res.status(isHealthy ? 200 : 500).json(response);
});

export default router;
export { router };
