import { Request, Response, NextFunction } from "express";
import { pool } from "../db";
import { redis } from "../redis";
import { logger } from "../lib/logger";
import bcrypt from "bcryptjs";

export async function validateApiKey(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const auth = req.headers.authorization;

  if (!auth || !auth.startsWith("Bearer ")) {
    res.status(401).json({
      error: "Missing API key. Use Authorization: Bearer fs_live_...",
    });
    return;
  }

  const key = auth.slice(7);

  if (!key.startsWith("fs_live_")) {
    res.status(401).json({ error: "Invalid API key format" });
    return;
  }

  try {
    const cached = await redis.get(`apikey:${key}`);
    if (cached === "valid") {
      next();
      return;
    }
    if (cached === "invalid") {
      res.status(401).json({ error: "Invalid API key" });
      return;
    }

    const prefix = key.slice(0, 15);
    const result = await pool.query(
      `SELECT id, key FROM api_keys WHERE key_prefix = $1`,
      [prefix],
    );

    let matchedId: string | null = null;
    for (const row of result.rows) {
      const match = await bcrypt.compare(key, row.key);
      if (match) {
        matchedId = row.id;
        break;
      }
    }

    if (!matchedId) {
      await redis.set(`apikey:${key}`, "invalid", { EX: 300 });
      res.status(401).json({ error: "Invalid API key" });
      return;
    }

    await redis.set(`apikey:${key}`, "valid", { EX: 300 });

    pool
      .query(`UPDATE api_keys SET last_used_at = NOW() WHERE id = $1`, [
        matchedId,
      ])
      .catch((err) => logger.error({ err }, "Failed to update last_used_at"));

    next();
  } catch (err) {
    logger.error({ err }, "API key validation error");
    res.status(500).json({ error: "Internal server error" });
  }
}
