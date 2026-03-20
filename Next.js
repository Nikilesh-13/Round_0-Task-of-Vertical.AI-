// =========================
// Next.js 14 Real-Time Dashboard (Simplified + Strong Architecture)
// =========================
// Tech: App Router, TypeScript, Zustand, Recharts, Tailwind, SSE
// Focus: Performance, Modularity, Accessibility, Error Handling

"scripts": {
  "start": "tsc && node dist/index.js",
  "dev": "ts-node src/index.ts",
  "build": "tsc"
}

// -------------------------
// 1. Zustand Store (global state)
// -------------------------
"use client";
import { create } from "zustand";
import { useEffect } from "react";

type DataPoint = { 
    time: string;
    value: number 
};

interface Store {
  data: DataPoint[];
  addPoint: (point: DataPoint) => void;
}

export const useDataStore = create<Store>((set) => ({
  data: [],
  addPoint: (point) =>
    set((state) => ({ data: [...state.data.slice(-50), point] })), // keep last 50 points
}));

// -------------------------
// 2. SSE Hook (real-time updates)
// -------------------------
export function useSSE() {
  const addPoint = useDataStore((s) => s.addPoint);

  useEffect(() => {
    const eventSource = new EventSource("/api/stream");

    eventSource.onmessage = (event) => {
      const parsed = JSON.parse(event.data);
      addPoint(parsed);
    };

    eventSource.onerror = () => {
      eventSource.close();
    };

    return () => eventSource.close();
  }, [addPoint]);
}

// -------------------------
// 3. Chart Component (Recharts)
// -------------------------
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { memo } from "react";

export const Chart = memo(() => {
  const data = useDataStore((s) => s.data);

  return (
    <div className="w-full h-[300px]" role="region" aria-label="Real-time data chart">
      <ResponsiveContainer>
        <LineChart data={data}>
          <XAxis dataKey="time" />
          <YAxis />
          <Tooltip />
          <Line type="monotone" dataKey="value" dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
});

// -------------------------
// 4. Error Boundary
// -------------------------
import React from "react";

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return <h2 role="alert">Something went wrong.</h2>;
    }
    return this.props.children;
  }
}

// -------------------------
// 5. Dashboard Page (App Router)
// -------------------------
export default function Dashboard() {
  useSSE();

  return (
    <main className="p-4 grid gap-4 md:grid-cols-2">
      <h1 className="text-xl font-bold col-span-full">Real-Time Dashboard</h1>

      <ErrorBoundary>
        <Chart />
      </ErrorBoundary>
    </main>
  );
}

// -------------------------
// 6. API Route (SSE Stream)
// app/api/stream/route.ts
// -------------------------
export async function GET() {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const interval = setInterval(() => {
        const data = {
          time: new Date().toLocaleTimeString(),
          value: Math.floor(Math.random() * 100),
        };

        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(data)}\n\n`)
        );
      }, 1000);

      return () => clearInterval(interval);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}

// -------------------------
// 7. Performance + Simplicity Notes
// -------------------------
// - Zustand avoids unnecessary re-renders (selector-based)
// - memo() prevents chart re-render unless data changes
// - Data slicing limits memory growth
// - SSE is lighter than WebSockets for uni-directional streaming
// - Lazy loading can be added via dynamic() if charts grow
// - Tailwind ensures responsive UI with minimal CSS

// -------------------------
// 8. Accessibility (WCAG)
// -------------------------
// - role="region" and aria-label for charts
// - role="alert" for error messages
// - semantic HTML (main, h1)
// - keyboard-safe UI (no traps)

// =========================
// END
// =========================
