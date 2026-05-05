import { logger } from "./logger";

const required = [
  "DATABASE_URL",
  "REDIS_URL",
  "ALLOWED_ORIGINS",
  "MASTER_KEY",
  "DASHBOARD_SECRET",
];

export function validateEnv() {
  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    logger.error(
      `Missing required environment variables: ${missing.join(", ")}`,
    );
    process.exit(1);
  }

  logger.info("Environment variables validated");
}
