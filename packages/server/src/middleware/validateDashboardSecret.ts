import { Request, Response, NextFunction } from "express";
import { timingSafeEqual } from "../lib/timingSafeEqual";

export function validateDashboardSecret(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const secret = req.headers["x-dashboard-secret"] as string;
  if (!secret || !timingSafeEqual(secret, process.env.DASHBOARD_SECRET ?? "")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}
