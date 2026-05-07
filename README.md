# FeedSync

Real-time event tracking and activity feeds for your app. Self-hosted, open-source, drop-in ready.

## What is FeedSync?

FeedSync gives you a backend + SDK to add real-time activity feeds and notification bells to any web app — like GitHub's notification system or Slack's activity feed, but running on your own infrastructure.

## Packages

| Package | Description |
|---|---|
| [`@feedsync/sdk`](https://www.npmjs.com/package/@feedsync/sdk) | JavaScript/TypeScript SDK — track events, subscribe to live streams |
| [`@feedsync/ui`](https://www.npmjs.com/package/@feedsync/ui) | React components — `<ActivityFeed />` and `<NotificationBell />` |
| [`feedsync-server`](https://hub.docker.com/r/sayyedfaisal06/feedsync-server) | Server Docker image — Express + PostgreSQL + Redis + WebSocket |

---

## Getting Started

### 1. Deploy the server

Create a `docker-compose.yml`:

```yaml
services:
  server:
    image: sayyedfaisal06/feedsync-server:latest
    ports:
      - "3001:3001"
    environment:
      DATABASE_URL: postgres://feedsync:feedsync@postgres:5432/feedsync
      REDIS_URL: redis://redis:6379
      MASTER_KEY: ${MASTER_KEY}
      DASHBOARD_SECRET: ${DASHBOARD_SECRET}
      ALLOWED_ORIGINS: ${ALLOWED_ORIGINS}
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy

  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: feedsync
      POSTGRES_PASSWORD: feedsync
      POSTGRES_DB: feedsync
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U feedsync"]
      interval: 5s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 5s
      retries: 5

volumes:
  postgres_data:
  redis_data:
```

Create a `.env` file:

```env
MASTER_KEY=a-long-random-secret
DASHBOARD_SECRET=another-long-random-secret
ALLOWED_ORIGINS=https://yourdomain.com
```

Start it:

```bash
docker compose up -d
```

The server runs on port `3001`. Database migrations run automatically on first boot.

### 2. Create a project and get an API key

Open the dashboard, go to **API Keys**, create a project, and copy your `fs_live_...` key.

Or use the API directly:

```bash
curl -X POST http://localhost:3001/auth/projects \
  -H "Authorization: Bearer $MASTER_KEY" \
  -H "Content-Type: application/json" \
  -d '{"name": "My App"}'
```

### 3. Install the SDK

```bash
npm install @feedsync/sdk
```

### 4. Track events

```ts
import { FeedSync } from '@feedsync/sdk';

const feed = new FeedSync({
  apiUrl: 'https://your-server.com',
  apiKey: 'fs_live_your_key_here',
});

await feed.track({
  userId: 'user_123',
  type: 'order_created',
  data: { orderId: 'ord_456', amount: 99.99 },
});
```

### 5. Subscribe to live events

```ts
const unsubscribe = feed.subscribe('user_123', (event) => {
  console.log(event.type, event.data);
});

// stop listening
unsubscribe();
```

### 6. Drop-in React components

```bash
npm install @feedsync/ui
```

```tsx
import { ActivityFeed, NotificationBell } from '@feedsync/ui';

<ActivityFeed
  userId="user_123"
  apiUrl="https://your-server.com"
  apiKey="fs_live_your_key_here"
/>

<NotificationBell
  userId="user_123"
  apiUrl="https://your-server.com"
  apiKey="fs_live_your_key_here"
/>
```

---

## Environment Variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `MASTER_KEY` | Super-admin key — create/delete projects and API keys, clear events |
| `DASHBOARD_SECRET` | Dashboard key — read events, view analytics, connect to global feed |
| `ALLOWED_ORIGINS` | Comma-separated list of allowed CORS origins |
| `PORT` | Server port (default: `3001`) |
| `RETENTION_DAYS` | Days to keep events (default: `30`) |

### Key hierarchy

There are three levels of access in FeedSync:

**`MASTER_KEY`** — Server owner only. Full control: create/delete projects, manage API keys, wipe all events. Never expose this to end users. Think of it as the root password.

**`DASHBOARD_SECRET`** — Used by the dashboard UI. Grants read access to events, analytics, and the global WebSocket feed. Kept in the dashboard's `.env` — not exposed to your app's users.

**`fs_live_...` API keys** — Generated per-project via the dashboard. What your app (or your users' apps) use to track events, read feeds, and subscribe to live streams. Stored hashed in the database — revoke individual keys without affecting others.

```
MASTER_KEY        → you (server owner)     full control
DASHBOARD_SECRET  → your dashboard         read + analytics
fs_live_...       → your app / your users  track + subscribe
```

---

## Self-hosting (run everything yourself)

If you want to run both the server and the dashboard from source instead of using the Docker Hub image:

### 1. Clone the repo

```bash
git clone https://github.com/sayyedfaisal06/feedsync.git
cd feedsync
npm install
```

### 2. Configure the server

```bash
cp packages/server/.env.example packages/server/.env
```

Edit `packages/server/.env`:

```env
PORT=3001
DATABASE_URL=postgresql://feedsync:feedsync@localhost:5433/feedsync
REDIS_URL=redis://localhost:6379
ALLOWED_ORIGINS=http://localhost:5173
MASTER_KEY=your-random-master-key
DASHBOARD_SECRET=your-random-dashboard-secret
```

### 3. Start Postgres and Redis

```bash
docker compose up postgres redis -d
```

### 4. Run the server

```bash
cd packages/server
npm run migrate   # first time only
npm run dev
```

### 5. Configure the dashboard

```bash
cp packages/dashboard/.env.example packages/dashboard/.env
```

Edit `packages/dashboard/.env` — the values must match what you set in the server `.env`:

```env
VITE_API_URL=http://localhost:3001
VITE_DASHBOARD_SECRET=your-random-dashboard-secret
VITE_MASTER_KEY=your-random-master-key
```

### 6. Run the dashboard

```bash
cd packages/dashboard
npm run dev
```

Open http://localhost:5173. Go to **API Keys**, create a project, and copy your `fs_live_...` key. Point your app's `FeedSync` client at `http://localhost:3001` with that key.

---

## Architecture

```
Your App
  └── @feedsync/sdk ──► FeedSync Server (Docker)
  └── @feedsync/ui          ├── PostgreSQL  (events storage)
                            ├── Redis       (pub/sub + rate limiting)
                            └── WebSocket   (live event streaming)
```

---

## License

MIT
