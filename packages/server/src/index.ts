import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import http from "http";
import helmet from "helmet";
import compression from "compression";
import { validateEnv } from "./lib/env";
import { logger } from "./lib/logger";
import { pool } from "./db";
import { connectRedis, redis } from "./redis";
import {
  connectSubscriber,
  disconnectSubscriber,
  setupWebSocket,
} from "./websocket";
import { requestLogger } from "./middleware/requestLogger";
import { requestTimeout } from "./middleware/timeout";
import { validateApiKey } from "./middleware/validateApiKey";
import { rateLimit } from "./middleware/rateLimit";
import { validateEvent } from "./middleware/validateEvent";
import { validateMasterKey } from "./middleware/validateMasterKey";
import eventsRouter from "./routes/events";
import statsRouter from "./routes/stats";
import authRouter from "./routes/auth";
import proxyRouter from "./routes/proxy";
import { runRetention } from "./jobs/retention";
import { validateAuth } from "./middleware/validateAuth";

dotenv.config();
validateEnv();

const app = express();

app.use(helmet());
app.use(compression());
app.use(
  cors({
    origin: (origin, callback) => {
      const allowed = (process.env.ALLOWED_ORIGINS ?? "")
        .split(",")
        .map((o) => o.trim());

      // block all no-origin requests in production
      if (!origin) {
        if (process.env.NODE_ENV === "production") {
          callback(new Error("CORS: no origin header"));
          return;
        }
        return callback(null, true); // allow in dev (curl etc)
      }

      if (allowed.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS: origin ${origin} not allowed`));
      }
    },
    credentials: true,
  }),
);

app.use(express.json({ limit: "50kb" }));
app.use(requestLogger);
app.use(requestTimeout);

const PORT = parseInt(String(process.env.PORT ?? "3001"), 10);
if (isNaN(PORT)) {
  logger.error("PORT must be a valid integer");
  process.exit(1);
}

app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    const redisPing = await redis.ping();
    res.json({
      status: "ok",
      postgres: "connected",
      redis: redisPing === "PONG" ? "connected" : "error",
    });
  } catch (err) {
    res.status(500).json({ status: "error", error: String(err) });
  }
});

app.use("/auth/projects", validateMasterKey);
app.use("/auth/keys", validateMasterKey);
app.use("/auth", authRouter);
app.use("/stats", statsRouter);
app.use("/proxy", proxyRouter);
app.use(
  "/events",
  (req, res, next) => {
    if (req.method === "POST") {
      validateApiKey(req, res, () =>
        rateLimit(req, res, () => validateEvent(req, res, next)),
      );
    } else if (req.method === "DELETE") {
      validateMasterKey(req, res, next);
    } else {
      // GET accepts fs_live_... API keys or the DASHBOARD_SECRET
      validateAuth(req, res, next);
    }
  },
  eventsRouter,
);

async function start() {
  try {
    await connectRedis();
  } catch (err) {
    logger.error({ err }, "Failed to connect to Redis");
    process.exit(1);
  }

  try {
    await connectSubscriber();
  } catch (err) {
    logger.error({ err }, "Failed to connect Redis subscriber");
    process.exit(1);
  }

  try {
    await pool.query("SELECT 1");
    logger.info("Postgres connected");
  } catch (err) {
    logger.error({ err }, "Failed to connect to Postgres");
    process.exit(1);
  }

  const server = http.createServer(app);
  setupWebSocket(server);

  server.listen(PORT, () => {
    logger.info(`Server running on port ${PORT}`);
  });

  runRetention();
  setInterval(runRetention, 24 * 60 * 60 * 1000);

  async function shutdown(signal: string) {
    logger.info(`${signal} received — shutting down gracefully`);
    server.close(async () => {
      logger.info("HTTP server closed");
      try {
        await disconnectSubscriber();
        await pool.end();
        logger.info("Postgres disconnected");
        await redis.quit();
        logger.info("Redis disconnected");
        process.exit(0);
      } catch (err) {
        logger.error({ err }, "Error during shutdown");
        process.exit(1);
      }
    });
    setTimeout(() => {
      logger.error("Forced shutdown after timeout");
      process.exit(1);
    }, 10000);
  }

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

start();
