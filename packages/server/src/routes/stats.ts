import { Router } from "express";
import { pool } from "../db";
import { redis } from "../redis";

const router = Router();
const CACHE_TTL = 10; // seconds

router.get("/", async (req, res) => {
  try {
    const cached = await redis.get("stats:global");
    if (cached) {
      res.json(JSON.parse(cached));
      return;
    }

    const [totals, byType, eventsPerMinute] = await Promise.all([
      pool.query(`
        SELECT
          COUNT(*) AS total_events,
          COUNT(DISTINCT user_id) AS unique_users
        FROM events
      `),
      pool.query(`
        SELECT type, COUNT(*) AS count
        FROM events
        GROUP BY type
        ORDER BY count DESC
      `),
      pool.query(`
        SELECT COUNT(*) AS count
        FROM events
        WHERE created_at > NOW() - INTERVAL '1 minute'
      `),
    ]);

    const stats = {
      total_events: Number(totals.rows[0].total_events),
      unique_users: Number(totals.rows[0].unique_users),
      events_per_minute: Number(eventsPerMinute.rows[0].count),
      by_type: byType.rows.map((r) => ({
        type: r.type,
        count: Number(r.count),
      })),
    };

    await redis.set("stats:global", JSON.stringify(stats), { EX: CACHE_TTL });
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

export default router;
