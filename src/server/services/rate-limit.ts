import "server-only";
import { env } from "@/lib/env";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

export function rateLimit(key: string) {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + env.RATE_LIMIT_WINDOW_MS });
    return;
  }

  bucket.count += 1;
  if (bucket.count > env.RATE_LIMIT_MAX) {
    throw new Error("Too many requests. Please slow down for a moment.");
  }
}
