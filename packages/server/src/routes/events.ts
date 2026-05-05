import { Router } from "express";
import { pool } from "../db";
import { redis } from "../redis";

const router = Router();

// POST /events — ingest a new event
router.post("/", async (req, res) => {
  const { userId, type, data } = req.body;

  if (!userId || !type) {
    res.status(400).json({ error: "userId and type are required" });
    return;
  }

  try {
    const result = await pool.query(
      `INSERT INTO events (user_id, type, data)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [userId, type, data ?? {}],
    );

    const event = result.rows[0];
    await redis.publish(`events:${userId}`, JSON.stringify(event));
    await redis.publish(`events:*`, JSON.stringify(event));

    res.status(201).json(event);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create event" });
  }
});

// GET /events — global feed (all users) or filtered by userId
router.get("/", async (req, res) => {
  const { userId, type, limit = "20", offset = "0" } = req.query;

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (userId) {
    params.push(userId);
    conditions.push(`user_id = $${params.length}`);
  }

  if (type) {
    params.push(type);
    conditions.push(`type = $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  params.push(Number(limit));
  const limitClause = `LIMIT $${params.length}`;

  params.push(Number(offset));
  const offsetClause = `OFFSET $${params.length}`;

  try {
    const result = await pool.query(
      `SELECT * FROM events ${where} ORDER BY created_at DESC ${limitClause} ${offsetClause}`,
      params,
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch events" });
  }
});

// GET /events/:userId — fetch feed for a specific user (keep for SDK compat)
router.get("/:userId", async (req, res) => {
  const { userId } = req.params;
  const { limit = "20", offset = "0", type } = req.query;

  const params: unknown[] = [userId];
  let typeClause = "";

  if (type) {
    params.push(type);
    typeClause = `AND type = $${params.length}`;
  }

  params.push(Number(limit));
  params.push(Number(offset));

  try {
    const result = await pool.query(
      `SELECT * FROM events
       WHERE user_id = $1 ${typeClause}
       ORDER BY created_at DESC
       LIMIT $${params.length - 1}
       OFFSET $${params.length}`,
      params,
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch events" });
  }
});

export default router;
