import { Topbar } from "../components/Topbar";

function CodeBlock({
  code,
  language = "typescript",
}: {
  code: string;
  language?: string;
}) {
  const [copied, setCopied] = useState(false);

  function copy() {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div style={{ position: "relative", marginBottom: 20 }}>
      <div
        style={{
          background: "#1e1e2e",
          borderRadius: 8,
          padding: "16px 20px",
          overflow: "auto",
        }}
      >
        <pre
          style={{
            margin: 0,
            fontSize: 12,
            lineHeight: 1.7,
            fontFamily: 'ui-monospace, "SF Mono", monospace',
            color: "#cdd6f4",
            whiteSpace: "pre",
          }}
        >
          {code}
        </pre>
      </div>
      <button
        onClick={copy}
        style={{
          position: "absolute",
          top: 10,
          right: 10,
          padding: "4px 10px",
          borderRadius: 5,
          background: copied ? "#22c55e" : "rgba(255,255,255,0.1)",
          color: "#fff",
          border: "none",
          fontSize: 11,
          fontWeight: 600,
          cursor: "pointer",
          fontFamily: "inherit",
          transition: "background 0.2s",
        }}
      >
        {copied ? "Copied!" : "Copy"}
      </button>
    </div>
  );
}

import { useState } from "react";

export function SdkDocsPage() {
  return (
    <>
      <Topbar
        title="SDK Docs"
        sub="How to integrate FeedSync"
        userId="u1"
      />
      <div
        style={{
          flex: 1,
          padding: "24px",
          maxWidth: 960,
          width: "100%",
          margin: "0 auto",
        }}
      >
        {/* install */}
        <div
          style={{
            background: "#fff",
            border: "1px solid #ebebeb",
            borderRadius: 12,
            padding: "20px",
            marginBottom: 16,
          }}
        >
          <div
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: "#111",
              marginBottom: 4,
            }}
          >
            Installation
          </div>
          <div style={{ fontSize: 13, color: "#888", marginBottom: 16 }}>
            Install the SDK in your project
          </div>
          <CodeBlock code={`npm install @feedsync/sdk`} />
        </div>

        {/* track */}
        <div
          style={{
            background: "#fff",
            border: "1px solid #ebebeb",
            borderRadius: 12,
            padding: "20px",
            marginBottom: 16,
          }}
        >
          <div
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: "#111",
              marginBottom: 4,
            }}
          >
            Track an event
          </div>
          <div style={{ fontSize: 13, color: "#888", marginBottom: 16 }}>
            Send events from your backend or frontend
          </div>
          <CodeBlock
            code={`import { FeedSync } from '@feedsync/sdk';

const feed = new FeedSync({
  apiUrl: 'https://your-server.com',
  apiKey: 'fs_live_your_key_here',
});

// track an event
await feed.track({
  userId: 'user_123',
  type: 'order_created',
  data: {
    orderId: 'ord_456',
    amount: 99.99,
    currency: 'USD',
  },
});`}
          />
        </div>

        {/* subscribe */}
        <div
          style={{
            background: "#fff",
            border: "1px solid #ebebeb",
            borderRadius: 12,
            padding: "20px",
            marginBottom: 16,
          }}
        >
          <div
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: "#111",
              marginBottom: 4,
            }}
          >
            Subscribe to live events
          </div>
          <div style={{ fontSize: 13, color: "#888", marginBottom: 16 }}>
            Listen to real-time events for a user
          </div>
          <CodeBlock
            code={`// subscribe to a user's feed
const unsubscribe = feed.subscribe('user_123', (event) => {
  console.log('New event:', event.type, event.data);
});

// unsubscribe when done
unsubscribe();`}
          />
        </div>

        {/* react components */}
        <div
          style={{
            background: "#fff",
            border: "1px solid #ebebeb",
            borderRadius: 12,
            padding: "20px",
            marginBottom: 16,
          }}
        >
          <div
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: "#111",
              marginBottom: 4,
            }}
          >
            React components
          </div>
          <div style={{ fontSize: 13, color: "#888", marginBottom: 16 }}>
            Drop-in UI components for React apps
          </div>
          <CodeBlock code={`npm install @feedsync/ui`} />
          <CodeBlock
            code={`import { ActivityFeed, NotificationBell } from '@feedsync/ui';

// live activity feed
<ActivityFeed
  userId="user_123"
  apiUrl="https://your-server.com"
  apiKey="fs_live_your_key_here"
/>

// notification bell with unread count
<NotificationBell
  userId="user_123"
  apiUrl="https://your-server.com"
  apiKey="fs_live_your_key_here"
/>`}
          />
        </div>

        {/* event types */}
        <div
          style={{
            background: "#fff",
            border: "1px solid #ebebeb",
            borderRadius: 12,
            padding: "20px",
            marginBottom: 16,
          }}
        >
          <div
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: "#111",
              marginBottom: 4,
            }}
          >
            Event type rules
          </div>
          <div style={{ fontSize: 13, color: "#888", marginBottom: 16 }}>
            Keep your event types consistent
          </div>
          <CodeBlock
            code={`// ✅ valid types
order_created
payment.received
user-signed-up
pageView

// ❌ invalid types (will be rejected)
"order created"   // no spaces
order_created!    // no special chars
$payment          // no special chars`}
          />
        </div>

        {/* get feed */}
        <div
          style={{
            background: "#fff",
            border: "1px solid #ebebeb",
            borderRadius: 12,
            padding: "20px",
          }}
        >
          <div
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: "#111",
              marginBottom: 4,
            }}
          >
            Fetch historical feed
          </div>
          <div style={{ fontSize: 13, color: "#888", marginBottom: 16 }}>
            Get past events for a user
          </div>
          <CodeBlock
            code={`// get last 20 events for a user
const events = await feed.getFeed('user_123', 20);

// get all events with filters
const events = await feed.getEvents({
  userId: 'user_123',
  type: 'order_created',
  limit: 50,
  offset: 0,
});`}
          />
        </div>
      </div>
    </>
  );
}
