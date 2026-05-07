export interface FeedSyncOptions {
  apiUrl: string;
  apiKey?: string;
  onReconnect?: (attempt: number, delay: number) => void;
  onError?: (err: unknown) => void;
}

export interface FeedEvent {
  id: string;
  user_id: string;
  type: string;
  data: Record<string, unknown>;
  created_at: string;
}

export interface TrackParams {
  userId: string;
  type: string;
  data?: Record<string, unknown>;
}

export interface GetEventsParams {
  userId?: string;
  type?: string;
  limit?: number;
  offset?: number;
}

export interface Stats {
  total_events: number;
  unique_users: number;
  events_per_minute: number;
  by_type: { type: string; count: number }[];
}

export class FeedSync {
  private apiUrl: string;
  private apiKey?: string;
  private onReconnect?: (attempt: number, delay: number) => void;
  private onError?: (err: unknown) => void;

  constructor(options: FeedSyncOptions) {
    this.apiUrl = options.apiUrl.replace(/\/$/, "");
    this.apiKey = options.apiKey;
    this.onReconnect = options.onReconnect;
    this.onError = options.onError;
  }

  // ── private helpers ──────────────────────────────────────────────

  private bearerHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (this.apiKey) {
      headers["Authorization"] = `Bearer ${this.apiKey}`;
    }
    return headers;
  }

  // ── public API ───────────────────────────────────────────────────

  async track(params: TrackParams, retries = 3): Promise<FeedEvent> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < retries; attempt++) {
      try {
        const res = await fetch(`${this.apiUrl}/events`, {
          method: "POST",
          headers: this.bearerHeaders(),
          body: JSON.stringify(params),
          signal: AbortSignal.timeout(5000),
        });

        if (!res.ok) {
          if (res.status >= 400 && res.status < 500) {
            throw new Error(`FeedSync track failed: ${res.statusText}`);
          }
          throw new Error(`FeedSync server error: ${res.status}`);
        }

        return res.json();
      } catch (err) {
        lastError = err as Error;
        if (attempt < retries - 1) {
          const delay = Math.min(300 * Math.pow(2, attempt), 3000);
          await new Promise((r) => setTimeout(r, delay));
        }
      }
    }

    throw lastError;
  }

  async getEvents(params: GetEventsParams = {}): Promise<FeedEvent[]> {
    const query = new URLSearchParams();
    if (params.userId) query.set("userId", params.userId);
    if (params.type) query.set("type", params.type);
    if (params.limit) query.set("limit", String(params.limit));
    if (params.offset) query.set("offset", String(params.offset));

    const res = await fetch(`${this.apiUrl}/events?${query}`, {
      headers: this.bearerHeaders(),
    });
    if (!res.ok)
      throw new Error(`FeedSync getEvents failed: ${res.statusText}`);
    return res.json();
  }

  async getFeed(userId: string, limit = 20): Promise<FeedEvent[]> {
    return this.getEvents({ userId, limit });
  }

  async getStats(): Promise<Stats> {
    const res = await fetch(`${this.apiUrl}/stats`, {
      headers: this.bearerHeaders(),
    });
    if (!res.ok) throw new Error(`FeedSync getStats failed: ${res.statusText}`);
    return res.json();
  }

  subscribe(
    userId: string | null,
    onEvent: (event: FeedEvent) => void,
  ): () => void {
    let ws: WebSocket | null = null;
    let stopped = false;
    let retryCount = 0;
    const maxDelay = 30000;
    const apiUrl = this.apiUrl;
    const apiKey = this.apiKey;
    const onReconnect = this.onReconnect;
    const onError = this.onError;

    function connect() {
      if (stopped) return;

      const wsUrl = apiUrl.replace(/^http/, "ws");
      ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        retryCount = 0;
        if (apiKey) {
          ws!.send(JSON.stringify({ type: "auth", apiKey }));
        } else {
          const channel = userId ?? "*";
          ws!.send(JSON.stringify({ type: "subscribe", userId: channel }));
        }
      };

      ws.onmessage = (msg) => {
        try {
          const parsed = JSON.parse(msg.data);
          if (parsed.type === "authenticated") {
            const channel = userId ?? "*";
            ws!.send(JSON.stringify({ type: "subscribe", userId: channel }));
            return;
          }
          if (parsed.type === "subscribed") return;
          if (parsed.error) {
            onError?.(parsed.error);
            return;
          }
          onEvent(parsed as FeedEvent);
        } catch (err) {
          onError?.(err);
        }
      };

      ws.onclose = () => {
        if (stopped) return;
        const delay = Math.min(500 * Math.pow(2, retryCount), maxDelay);
        retryCount++;
        onReconnect?.(retryCount, delay);
        setTimeout(connect, delay);
      };

      ws.onerror = (err) => {
        onError?.(err);
        ws?.close();
      };
    }

    connect();

    return () => {
      stopped = true;
      ws?.close();
      ws = null;
    };
  }
}
