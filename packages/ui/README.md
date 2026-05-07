# @feedsync/ui

React UI components for [FeedSync](https://github.com/you/feedsync) — drop-in activity feed and notification bell.

## Installation

```bash
npm install @feedsync/ui @feedsync/sdk
```

## Components

### ActivityFeed

```tsx
import { ActivityFeed } from "@feedsync/ui";

<ActivityFeed
  userId="user_123"
  apiUrl="https://your-server.com"
  apiKey="fs_live_your_key_here"
  limit={20}
/>;
```

### NotificationBell

```tsx
import { NotificationBell } from "@feedsync/ui";

<NotificationBell
  userId="user_123"
  apiUrl="https://your-server.com"
  apiKey="fs_live_your_key_here"
/>;
```

## Requirements

- React 18+
- `@feedsync/sdk` peer dependency

## ESM only

This package ships ESM only. Works with Vite, Next.js app router, and all modern bundlers.
