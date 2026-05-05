import { Request, Response, NextFunction } from "express";

const TIMEOUT_MS = 10000; // 10 seconds

export function requestTimeout(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const timer = setTimeout(() => {
    if (!res.headersSent) {
      res.status(503).json({ error: "Request timeout" });
    }
  }, TIMEOUT_MS);

  res.on("finish", () => clearTimeout(timer));
  res.on("close", () => clearTimeout(timer));

  next();
}
