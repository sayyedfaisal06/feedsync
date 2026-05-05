import { Pool } from "pg";
import dotenv from "dotenv";
import { logger } from "./lib/logger";
dotenv.config();

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20, // max connections in pool
  min: 2, // keep 2 connections warm
  idleTimeoutMillis: 30000, // close idle connections after 30s
  connectionTimeoutMillis: 5000, // fail fast if can't connect in 5s
  allowExitOnIdle: false,
});

pool.on("error", (err) => {
  logger.error({ err }, "Postgres pool error");
});

pool.on("connect", () => {
  logger.info("Postgres client connected");
});
