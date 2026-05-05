import { WebSocketServer, WebSocket } from "ws";
import { createClient } from "redis";
import { Server } from "http";
import { pool } from "./db";
import { redis } from "./redis";
import { logger } from "./lib/logger";
import bcrypt from "bcryptjs";

const subscribers = new Map<string, Set<WebSocket>>();

async function validateKey(key: string): Promise<boolean> {
  if (!key.startsWith("fs_live_")) return false;

  // check Redis cache first
  const cached = await redis.get(`apikey:${key}`);
  if (cached === "valid") return true;
  if (cached === "invalid") return false;

  const prefix = key.slice(0, 15);
  const result = await pool.query(
    `SELECT id, key FROM api_keys WHERE key_prefix = $1`,
    [prefix],
  );

  for (const row of result.rows) {
    const match = await bcrypt.compare(key, row.key);
    if (match) {
      await redis.set(`apikey:${key}`, "valid", { EX: 300 });
      return true;
    }
  }

  await redis.set(`apikey:${key}`, "invalid", { EX: 300 });
  return false;
}

export function setupWebSocket(server: Server) {
  const wss = new WebSocketServer({ server });

  const subscriber = createClient({ url: process.env.REDIS_URL });
  subscriber.connect();

  subscriber.on("error", (err) =>
    logger.error({ err }, "Redis subscriber error"),
  );

  wss.on("connection", (ws) => {
    let currentUserId: string | null = null;
    let authenticated = false;

    // kick unauthenticated connections after 5s
    const authTimeout = setTimeout(() => {
      if (!authenticated) {
        ws.send(JSON.stringify({ error: "Authentication timeout" }));
        ws.close();
      }
    }, 5000);

    ws.on("message", async (raw) => {
      try {
        const msg = JSON.parse(raw.toString());

        // auth message: { type: 'auth', apiKey: 'fs_live_...' }
        if (msg.type === "auth") {
          // allow dashboard secret as well
          const isDashboard = msg.apiKey === process.env.DASHBOARD_SECRET;
          const isValidKey = isDashboard || (await validateKey(msg.apiKey));

          if (!isValidKey) {
            ws.send(JSON.stringify({ error: "Invalid API key" }));
            ws.close();
            return;
          }

          authenticated = true;
          clearTimeout(authTimeout);
          ws.send(JSON.stringify({ type: "authenticated" }));
          return;
        }

        // must be authenticated before subscribing
        if (!authenticated) {
          ws.send(JSON.stringify({ error: "Not authenticated" }));
          ws.close();
          return;
        }

        if (msg.type === "subscribe" && msg.userId) {
          currentUserId = msg.userId;
          if (!currentUserId) {
            ws.send(JSON.stringify({ error: "Invalid userId" }));
            ws.close();
            return;
          }

          if (!subscribers.has(currentUserId)) {
            subscribers.set(currentUserId, new Set());

            subscriber.subscribe(`events:${currentUserId}`, (payload) => {
              const sockets = subscribers.get(currentUserId!);
              if (!sockets) return;
              for (const socket of sockets) {
                if (socket.readyState === WebSocket.OPEN) {
                  socket.send(payload);
                }
              }
            });
          }

          subscribers.get(currentUserId)!.add(ws);
          ws.send(
            JSON.stringify({ type: "subscribed", userId: currentUserId }),
          );
        }
      } catch {
        ws.send(JSON.stringify({ error: "Invalid message" }));
      }
    });

    ws.on("close", () => {
      clearTimeout(authTimeout);
      if (currentUserId) {
        subscribers.get(currentUserId)?.delete(ws);
      }
    });
  });

  logger.info("WebSocket server ready");
}
