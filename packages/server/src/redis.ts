import { createClient } from "redis";
import dotenv from "dotenv";
import { logger } from "./lib/logger";
dotenv.config();

export const redis = createClient({
  url: process.env.REDIS_URL,
});

redis.on("error", (err) => logger.error({ err }, "Redis error"));

export async function connectRedis() {
  await redis.connect();
  logger.info("Redis connected");
}
