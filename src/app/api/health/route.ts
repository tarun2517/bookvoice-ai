import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ensureStorage, storagePath } from "@/server/services/storage";

export const runtime = "nodejs";

export async function GET() {
  try {
    await ensureStorage();
    await db.user.count();

    return NextResponse.json({
      ok: true,
      storage: {
        uploads: storagePath("uploads"),
        audio: storagePath("audio")
      }
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Health check failed"
      },
      { status: 500 }
    );
  }
}
