import crypto from "crypto";

export function generateApiKey(): string {
  const random = crypto.randomBytes(24).toString("base64url");
  return `fs_live_${random}`;
}
