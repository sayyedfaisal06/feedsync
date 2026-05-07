import { Router } from "express";
import { pool } from "../db";
import { redis } from "../redis";
import { logger } from "../lib/logger";
import { validateAuth } from "../middleware/validateAuth";

const router = Router();
const CACHE_TTL = 10;

router.get("/", validateAuth, async (req, res) => {
  try {
    const cached = await redis.get("stats:global");
    if (cached) {
      res.json(JSON.parse(cached));
      return;
    }

    const [total, unique, rpm, byType] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS total FROM events`),
      pool.query(
        `SELECT COUNT(DISTINCT user_id)::int AS unique_users FROM events`,
      ),
      pool.query(
        `SELECT COUNT(*)::int AS count FROM events WHERE created_at > NOW() - INTERVAL '1 minute'`,
      ),
      pool.query(
        `SELECT type, COUNT(*)::int AS count FROM events GROUP BY type ORDER BY count DESC LIMIT 10`,
      ),
    ]);

    const stats = {
      total_events: total.rows[0].total,
      unique_users: unique.rows[0].unique_users,
      events_per_minute: rpm.rows[0].count,
      by_type: byType.rows,
    };

    await redis.set("stats:global", JSON.stringify(stats), { EX: CACHE_TTL });
    res.json(stats);
  } catch (err) {
    logger.error({ err }, "Failed to fetch stats");
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

export default router;
