import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { logger } from "@ghost-corp/shared";
import healthRouter from "./routes/health";
import { errorHandler } from "./middleware/errorHandler";

const app = express();

// Secure app with Helmet headers
app.use(helmet());

// Enable Cross-Origin Resource Sharing
app.use(cors({ origin: "*" }));

// Request parsing middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Global Rate Limiting - 100 requests per 15 minutes per IP
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Please try again later." },
});
app.use("/api/", apiLimiter);

// Log HTTP Requests
app.use((req, _res, next) => {
  logger.info(
    { method: req.method, url: req.url, ip: req.ip },
    `HTTP ${req.method} ${req.url}`
  );
  next();
});

// API Routes
app.use("/api/health", healthRouter);

// Error Handling Middleware (must be registered last)
app.use(errorHandler);

export default app;
export { app };
