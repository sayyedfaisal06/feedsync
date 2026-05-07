import { Request, Response, NextFunction } from "express";
import { timingSafeEqual } from "../lib/timingSafeEqual";

export function validateMasterKey(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Bearer ")) {
    res.status(401).json({ error: "Missing master key" });
    return;
  }
  const key = auth.slice(7);
  if (!timingSafeEqual(key, process.env.MASTER_KEY ?? "")) {
    res.status(401).json({ error: "Invalid master key" });
    return;
  }
  next();
}
