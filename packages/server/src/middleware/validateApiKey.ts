import { Request, Response, NextFunction } from "express";
import { pool } from "../db";
import { redis } from "../redis";
import bcrypt from "bcryptjs";

export async function validateApiKey(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const auth = req.headers.authorization;

  if (!auth || !auth.startsWith("Bearer ")) {
    res
      .status(401)
      .json({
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

    // use prefix to narrow DB lookup
    const prefix = key.slice(0, 15);
    const result = await pool.query(
      `SELECT id, key FROM api_keys WHERE key_prefix = $1`,
      [prefix],
    );

    let matched = false;
    for (const row of result.rows) {
      const match = await bcrypt.compare(key, row.key);
      if (match) {
        matched = true;
        pool
          .query(`UPDATE api_keys SET last_used_at = NOW() WHERE id = $1`, [
            row.id,
          ])
          .catch(console.error);
        break;
      }
    }

    if (!matched) {
      await redis.set(`apikey:${key}`, "invalid", { EX: 300 });
      res.status(401).json({ error: "Invalid API key" });
      return;
    }

    await redis.set(`apikey:${key}`, "valid", { EX: 300 });
    next();
  } catch (err) {
    console.error("API key validation error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
}
