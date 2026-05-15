import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/server/services/auth";

export async function GET(_: Request, context: { params: Promise<{ jobId: string }> }) {
  const user = await requireUser();
  const { jobId } = await context.params;
  const job = await db.audioJob.findFirst({
    where: { id: jobId, userId: user.id },
    include: {
      files: true,
      chapters: { include: { chapter: true } }
    }
  });

  if (!job) {
    return NextResponse.json({ error: "Job not found." }, { status: 404 });
  }

  return NextResponse.json({ job });
}
