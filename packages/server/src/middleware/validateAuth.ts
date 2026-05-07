import { Request, Response, NextFunction } from "express";
import { timingSafeEqual } from "../lib/timingSafeEqual";
import { validateApiKey } from "./validateApiKey";

// Accepts either an fs_live_... API key or the DASHBOARD_SECRET via Authorization: Bearer
export function validateAuth(req: Request, res: Response, next: NextFunction) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const token = auth.slice(7);
  if (token.startsWith("fs_live_")) {
    return validateApiKey(req, res, next);
  }
  if (timingSafeEqual(token, process.env.DASHBOARD_SECRET ?? "")) {
    return next();
  }
  res.status(401).json({ error: "Unauthorized" });
}
