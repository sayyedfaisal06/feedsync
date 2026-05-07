import { pool } from "../db";
import { logger } from "../lib/logger";

const RETENTION_DAYS = 30;

export async function runRetention() {
  try {
    const result = await pool.query(
      `DELETE FROM events WHERE created_at < NOW() - ($1 * INTERVAL '1 day') RETURNING id`,
      [RETENTION_DAYS],
    );
    if (result.rowCount && result.rowCount > 0) {
      logger.info(
        `Retention: deleted ${result.rowCount} events older than ${RETENTION_DAYS} days`,
      );
    }
  } catch (err) {
    logger.error({ err }, "Retention job failed");
  }
}
