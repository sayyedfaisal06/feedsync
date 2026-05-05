import { Request, Response, NextFunction } from "express";
import { redis } from "../redis";
import { logger } from "../lib/logger";

const WINDOW_SECONDS = 60;
const MAX_REQUESTS = 60;

export async function rateLimit(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const auth = req.headers.authorization;
  if (!auth) {
    next();
    return;
  }

  const key = `ratelimit:${auth.slice(7)}`;

  try {
    const count = await redis.incr(key);

    if (count === 1) {
      await redis.expire(key, WINDOW_SECONDS);
    }

    res.setHeader("X-RateLimit-Limit", MAX_REQUESTS);
    res.setHeader("X-RateLimit-Remaining", Math.max(0, MAX_REQUESTS - count));

    if (count > MAX_REQUESTS) {
      const ttl = await redis.ttl(key);
      res.setHeader("Retry-After", ttl);
      res.status(429).json({
        error: "Rate limit exceeded",
        limit: MAX_REQUESTS,
        window: `${WINDOW_SECONDS}s`,
        retry_after: ttl,
      });
      return;
    }

    next();
  } catch (err) {
    logger.error({ err }, "Rate limit error");
    next();
  }
}
