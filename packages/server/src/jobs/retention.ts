import { pool } from "../db";
import { logger } from "../lib/logger";

const RETENTION_DAYS = 30;

export async function runRetention() {
  try {
    const result = await pool.query(
      `DELETE FROM events
       WHERE created_at < NOW() - INTERVAL '${RETENTION_DAYS} days'
       RETURNING id`,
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
