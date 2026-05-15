import "server-only";
import { db } from "@/lib/db";

export async function requireUser() {
  if (process.env.AUTH_MODE === "local-dev" || !process.env.AUTH_MODE) {
    return db.user.upsert({
      where: { email: "student@bookvoice.local" },
      update: {},
      create: {
        email: "student@bookvoice.local",
        name: "Student",
        settings: { create: {} },
        subscriptions: { create: { tier: "FREE", status: "active" } }
      }
    });
  }

  throw new Error("External auth is not configured. Add Clerk/Auth.js adapter in src/server/services/auth.ts.");
}
