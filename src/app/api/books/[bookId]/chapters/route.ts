import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/server/services/auth";

export async function GET(_: Request, context: { params: Promise<{ bookId: string }> }) {
  const user = await requireUser();
  const { bookId } = await context.params;
  const book = await db.book.findFirst({
    where: { id: bookId, userId: user.id },
    include: {
      chapters: { orderBy: { orderIndex: "asc" }, include: { audioFiles: { orderBy: { createdAt: "desc" }, take: 1 } } }
    }
  });

  if (!book) {
    return NextResponse.json({ error: "Book not found." }, { status: 404 });
  }

  return NextResponse.json({ book });
}

export async function PATCH(request: Request, context: { params: Promise<{ bookId: string }> }) {
  const user = await requireUser();
  const { bookId } = await context.params;
  const body = (await request.json()) as { chapters: Array<{ id: string; title: string; text: string }> };

  const book = await db.book.findFirst({ where: { id: bookId, userId: user.id } });
  if (!book) {
    return NextResponse.json({ error: "Book not found." }, { status: 404 });
  }

  await db.$transaction(
    body.chapters.map((chapter) =>
      db.chapter.updateMany({
        where: { id: chapter.id, bookId },
        data: {
          title: chapter.title.slice(0, 140),
          text: chapter.text,
          wordCount: chapter.text.split(/\s+/).filter(Boolean).length,
          isUserEdited: true
        }
      })
    )
  );

  return NextResponse.json({ ok: true });
}
