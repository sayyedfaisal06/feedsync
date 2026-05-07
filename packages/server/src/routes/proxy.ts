import { Router } from "express";
import { pool } from "../db";
import { redis } from "../redis";
import { logger } from "../lib/logger";
import { timingSafeEqual } from "../lib/timingSafeEqual";

const router = Router();
const MAX_REQUESTS = 60;
const WINDOW_SECONDS = 60;
const MAX_DATA_SIZE = 10 * 1024;
const VALID_TYPE = /^[a-zA-Z0-9_.-]+$/;

router.post("/events", async (req, res) => {
  const dashboardSecret = req.headers["x-dashboard-secret"] as string;
  if (
    !dashboardSecret ||
    !timingSafeEqual(dashboardSecret, process.env.DASHBOARD_SECRET ?? "")
  ) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const rlKey = `ratelimit:dashboard`;
  const count = await redis.incr(rlKey);
  if (count === 1) await redis.expire(rlKey, WINDOW_SECONDS);
  if (count > MAX_REQUESTS) {
    const ttl = await redis.ttl(rlKey);
    res.status(429).json({ error: "Rate limit exceeded", retry_after: ttl });
    return;
  }

  const { userId, type, data } = req.body;
  if (!userId || typeof userId !== "string") {
    res.status(400).json({ error: "userId is required" });
    return;
  }
  if (!type || typeof type !== "string" || !VALID_TYPE.test(type)) {
    res
      .status(400)
      .json({ error: "type is required and must be alphanumeric" });
    return;
  }
  if (data !== undefined) {
    if (typeof data !== "object" || Array.isArray(data) || data === null) {
      res.status(400).json({ error: "data must be a JSON object" });
      return;
    }
    if (Buffer.byteLength(JSON.stringify(data), "utf8") > MAX_DATA_SIZE) {
      res.status(400).json({ error: "data must be under 10KB" });
      return;
    }
  }

  try {
    const result = await pool.query(
      `INSERT INTO events (user_id, type, data) VALUES ($1, $2, $3) RETURNING *`,
      [userId, type, data ?? {}],
    );
    const event = result.rows[0];
    await redis.publish(`events:${userId}`, JSON.stringify(event));
    await redis.publish(`events:*`, JSON.stringify(event));
    res.status(201).json(event);
  } catch (err) {
    logger.error({ err }, "Failed to create event via proxy");
    res.status(500).json({ error: "Failed to create event" });
  }
});

export default router;
