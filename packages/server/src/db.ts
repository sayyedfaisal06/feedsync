import { Pool } from "pg";
import { logger } from "./lib/logger";
import dotenv from "dotenv";
dotenv.config();

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  min: 2,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  allowExitOnIdle: false,
  options: "-c statement_timeout=30000",
});

pool.on("error", (err) => {
  logger.error({ err }, "Postgres pool error");
});
