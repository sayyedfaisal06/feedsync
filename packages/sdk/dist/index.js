export class FeedSync {
    constructor(options) {
        this.ws = null;
        this.apiUrl = options.apiUrl.replace(/\/$/, "");
        this.apiKey = options.apiKey;
    }
    async track(params, retries = 3) {
        const headers = {
            "Content-Type": "application/json",
        };
        if (this.apiKey) {
            headers["Authorization"] = `Bearer ${this.apiKey}`;
        }
        let lastError = null;
        for (let attempt = 0; attempt < retries; attempt++) {
            try {
                const res = await fetch(`${this.apiUrl}/events`, {
                    method: "POST",
                    headers,
                    body: JSON.stringify(params),
                    signal: AbortSignal.timeout(5000), // 5s timeout per attempt
                });
                if (!res.ok) {
                    // don't retry 4xx — they won't change
                    if (res.status >= 400 && res.status < 500) {
                        throw new Error(`FeedSync track failed: ${res.statusText}`);
                    }
                    throw new Error(`FeedSync server error: ${res.status}`);
                }
                return res.json();
            }
            catch (err) {
                lastError = err;
                if (attempt < retries - 1) {
                    const delay = Math.min(300 * Math.pow(2, attempt), 3000);
                    await new Promise((r) => setTimeout(r, delay));
                }
            }
        }
        throw lastError;
    }
    // fetch events — pass no params for global feed
    async getEvents(params = {}) {
        const query = new URLSearchParams();
        if (params.userId)
            query.set("userId", params.userId);
        if (params.type)
            query.set("type", params.type);
        if (params.limit)
            query.set("limit", String(params.limit));
        if (params.offset)
            query.set("offset", String(params.offset));
        const res = await fetch(`${this.apiUrl}/events?${query}`);
        if (!res.ok)
            throw new Error(`FeedSync getEvents failed: ${res.statusText}`);
        return res.json();
    }
    // keep getFeed for backwards compat
    async getFeed(userId, limit = 20) {
        return this.getEvents({ userId, limit });
    }
    async getStats() {
        const res = await fetch(`${this.apiUrl}/stats`);
        if (!res.ok)
            throw new Error(`FeedSync getStats failed: ${res.statusText}`);
        return res.json();
    }
    // pass userId for user feed, omit for global feed
    subscribe(userId, onEvent) {
        let ws = null;
        let stopped = false;
        let retryCount = 0;
        const maxDelay = 30000;
        const apiUrl = this.apiUrl;
        const apiKey = this.apiKey;
        function connect() {
            if (stopped)
                return;
            const wsUrl = apiUrl.replace(/^http/, "ws");
            ws = new WebSocket(wsUrl);
            ws.onopen = () => {
                retryCount = 0;
                // send auth first
                if (apiKey) {
                    ws.send(JSON.stringify({ type: "auth", apiKey }));
                }
                else {
                    // no key — subscribe directly (backwards compat for open feeds)
                    const channel = userId ?? "*";
                    ws.send(JSON.stringify({ type: "subscribe", userId: channel }));
                }
            };
            ws.onmessage = (msg) => {
                try {
                    const parsed = JSON.parse(msg.data);
                    if (parsed.type === "authenticated") {
                        // now subscribe
                        const channel = userId ?? "*";
                        ws.send(JSON.stringify({ type: "subscribe", userId: channel }));
                        return;
                    }
                    if (parsed.type === "subscribed")
                        return;
                    if (parsed.error) {
                        console.error("FeedSync WS error:", parsed.error);
                        return;
                    }
                    onEvent(parsed);
                }
                catch {
                    console.error("FeedSync: failed to parse message", msg.data);
                }
            };
            ws.onclose = () => {
                if (stopped)
                    return;
                const delay = Math.min(500 * Math.pow(2, retryCount), maxDelay);
                retryCount++;
                console.log(`FeedSync: reconnecting in ${delay}ms (attempt ${retryCount})`);
                setTimeout(connect, delay);
            };
            ws.onerror = () => {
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
