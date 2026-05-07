import { Request, Response, NextFunction } from "express";
import { redis } from "../redis";
import crypto from "crypto";
import { logger } from "../lib/logger";

const WINDOW_SECONDS = 60;
const MAX_REQUESTS = 60;
const IP_MAX_REQUESTS = 30;

function hashKey(key: string): string {
  return crypto.createHash("sha256").update(key).digest("hex").slice(0, 16);
}

export async function rateLimit(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const auth = req.headers.authorization;
  const identifier = auth
    ? `ratelimit:key:${hashKey(auth.slice(7))}`
    : `ratelimit:ip:${req.ip}`;

  const limit = auth ? MAX_REQUESTS : IP_MAX_REQUESTS;

  try {
    const count = await redis.incr(identifier);
    if (count === 1) await redis.expire(identifier, WINDOW_SECONDS);

    res.setHeader("X-RateLimit-Limit", limit);
    res.setHeader("X-RateLimit-Remaining", Math.max(0, limit - count));

    if (count > limit) {
      const ttl = await redis.ttl(identifier);
      res.setHeader("Retry-After", ttl);
      res.status(429).json({
        error: "Rate limit exceeded",
        limit,
        window: `${WINDOW_SECONDS}s`,
        retry_after: ttl,
      });
      return;
    }

    next();
  } catch (err) {
    logger.error({ err }, "Rate limit check failed — failing open");
    next();
  }
}
