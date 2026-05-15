import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/server/services/auth";
import { enqueueAudioJob } from "@/server/jobs/audio";
import { audioRequestSchema } from "@/server/validators/audio";

export async function POST(request: Request, context: { params: Promise<{ bookId: string }> }) {
  try {
    const user = await requireUser();
    const { bookId } = await context.params;
    const input = audioRequestSchema.parse(await request.json());
    const book = await db.book.findFirst({ where: { id: bookId, userId: user.id }, include: { chapters: true } });

    if (!book) {
      return NextResponse.json({ error: "Book not found." }, { status: 404 });
    }

    const allowed = new Set(book.chapters.map((chapter) => chapter.id));
    const chapterIds = input.chapterIds.filter((id) => allowed.has(id));
    if (chapterIds.length === 0) {
      return NextResponse.json({ error: "No valid chapters selected." }, { status: 400 });
    }

    const job = await enqueueAudioJob({
      userId: user.id,
      bookId,
      chapterIds,
      voiceId: input.voiceId,
      speed: input.speed
    });

    return NextResponse.json({ jobId: job.id, status: job.status });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create audio job.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
