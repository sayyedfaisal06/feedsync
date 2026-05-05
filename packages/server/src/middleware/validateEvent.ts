import { Request, Response, NextFunction } from "express";

const MAX_DATA_SIZE_BYTES = 10 * 1024; // 10KB
const MAX_TYPE_LENGTH = 100;
const MAX_USER_ID_LENGTH = 256;
const VALID_TYPE_REGEX = /^[a-zA-Z0-9_.-]+$/;

export function validateEvent(req: Request, res: Response, next: NextFunction) {
  const { userId, type, data } = req.body;

  if (!userId || typeof userId !== "string") {
    res.status(400).json({ error: "userId is required and must be a string" });
    return;
  }

  if (userId.length > MAX_USER_ID_LENGTH) {
    res
      .status(400)
      .json({ error: `userId must be under ${MAX_USER_ID_LENGTH} characters` });
    return;
  }

  if (!type || typeof type !== "string") {
    res.status(400).json({ error: "type is required and must be a string" });
    return;
  }

  if (type.length > MAX_TYPE_LENGTH) {
    res
      .status(400)
      .json({ error: `type must be under ${MAX_TYPE_LENGTH} characters` });
    return;
  }

  if (!VALID_TYPE_REGEX.test(type)) {
    res
      .status(400)
      .json({
        error:
          "type must only contain letters, numbers, underscores, dots, or hyphens",
      });
    return;
  }

  if (data !== undefined) {
    if (typeof data !== "object" || Array.isArray(data) || data === null) {
      res.status(400).json({ error: "data must be a JSON object" });
      return;
    }

    const size = Buffer.byteLength(JSON.stringify(data), "utf8");
    if (size > MAX_DATA_SIZE_BYTES) {
      res
        .status(400)
        .json({ error: `data must be under ${MAX_DATA_SIZE_BYTES / 1024}KB` });
      return;
    }
  }

  next();
}
