import { WebSocketServer, WebSocket } from "ws";
import { createClient, RedisClientType } from "redis";
import { Server } from "http";
import { pool } from "./db";
import { redis } from "./redis";
import { logger } from "./lib/logger";
import { timingSafeEqual } from "./lib/timingSafeEqual";
import bcrypt from "bcryptjs";

const subscribers = new Map<string, Set<WebSocket>>();
let subscriber: RedisClientType;

async function validateKey(key: string): Promise<boolean> {
  if (!key.startsWith("fs_live_")) return false;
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

function ensureRedisSubscription(userId: string) {
  // capture userId by value in closure
  subscriber.subscribe(`events:${userId}`, (payload) => {
    const sockets = subscribers.get(userId);
    if (!sockets) return;
    for (const socket of sockets) {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(payload);
      }
    }
  });
}

function cleanupSubscriber(userId: string) {
  const sockets = subscribers.get(userId);
  if (!sockets || sockets.size === 0) {
    subscribers.delete(userId);
    subscriber
      .unsubscribe(`events:${userId}`)
      .catch((err) =>
        logger.error({ err }, `Failed to unsubscribe from events:${userId}`),
      );
  }
}

export async function connectSubscriber() {
  subscriber = createClient({ url: process.env.REDIS_URL }) as RedisClientType;
  subscriber.on("error", (err) =>
    logger.error({ err }, "Redis subscriber error"),
  );
  await subscriber.connect();
  logger.info("Redis subscriber connected");
}

export async function disconnectSubscriber() {
  await subscriber?.quit();
  logger.info("Redis subscriber disconnected");
}

export function setupWebSocket(server: Server) {
  const wss = new WebSocketServer({ server });

  wss.on("error", (err) => logger.error({ err }, "WebSocket server error"));

  wss.on("connection", (ws) => {
    let subscribedUserId: string | null = null;
    let authenticated = false;

    const authTimeout = setTimeout(() => {
      if (!authenticated) {
        ws.send(JSON.stringify({ error: "Authentication timeout" }));
        ws.close();
      }
    }, 5000);

    ws.on("message", async (raw) => {
      try {
        const msg = JSON.parse(raw.toString());

        if (msg.type === "auth") {
          const isDashboard = timingSafeEqual(
            msg.apiKey ?? "",
            process.env.DASHBOARD_SECRET ?? "",
          );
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

        if (!authenticated) {
          ws.send(JSON.stringify({ error: "Not authenticated" }));
          ws.close();
          return;
        }

        if (msg.type === "subscribe" && msg.userId) {
          // unsubscribe from previous channel if switching
          if (subscribedUserId && subscribedUserId !== msg.userId) {
            subscribers.get(subscribedUserId)?.delete(ws);
            cleanupSubscriber(subscribedUserId);
          }

          const userId: string = msg.userId;
          subscribedUserId = userId;

          if (!subscribers.has(userId)) {
            subscribers.set(userId, new Set());
            ensureRedisSubscription(userId);
          }

          subscribers.get(userId)!.add(ws);
          ws.send(JSON.stringify({ type: "subscribed", userId }));
        }
      } catch {
        ws.send(JSON.stringify({ error: "Invalid message" }));
      }
    });

    ws.on("close", () => {
      clearTimeout(authTimeout);
      if (subscribedUserId) {
        subscribers.get(subscribedUserId)?.delete(ws);
        cleanupSubscriber(subscribedUserId);
      }
    });

    ws.on("error", (err) =>
      logger.error({ err }, "WebSocket connection error"),
    );
  });

  logger.info("WebSocket server ready");
}
