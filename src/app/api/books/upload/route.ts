import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { requireUser } from "@/server/services/auth";
import { assertPdfUpload, parsePdf } from "@/server/services/pdf";
import { rateLimit } from "@/server/services/rate-limit";
import { saveUpload } from "@/server/services/storage";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    rateLimit(`upload:${user.id}`);
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing PDF file." }, { status: 400 });
    }

    assertPdfUpload(file, env.MAX_UPLOAD_MB * 1024 * 1024);
    const buffer = Buffer.from(await file.arrayBuffer());
    const parsed = await parsePdf(buffer);

    const existing = await db.book.findUnique({
      where: { userId_fileHash: { userId: user.id, fileHash: parsed.hash } }
    });

    if (existing) {
      return NextResponse.json({ bookId: existing.id, duplicate: true });
    }

    const book = await db.book.create({
      data: {
        userId: user.id,
        title: parsed.title,
        author: parsed.author,
        originalName: file.name,
        filePath: "",
        fileHash: parsed.hash,
        mimeType: file.type || "application/pdf",
        pageCount: parsed.pageCount,
        status: "PROCESSING"
      }
    });

    const filePath = await saveUpload(book.id, file.name, buffer);

    await db.$transaction([
      db.book.update({
        where: { id: book.id },
        data: {
          filePath,
          status: "READY",
          chapters: {
            create: parsed.chapters.map((chapter, index) => ({
              orderIndex: index + 1,
              title: chapter.title,
              text: chapter.text,
              confidence: chapter.confidence,
              wordCount: chapter.text.split(/\s+/).filter(Boolean).length
            }))
          }
        }
      }),
      db.usageMetric.upsert({
        where: { userId_periodKey: { userId: user.id, periodKey: monthKey() } },
        update: { uploadedBooks: { increment: 1 } },
        create: { userId: user.id, periodKey: monthKey(), uploadedBooks: 1 }
      })
    ]);

    return NextResponse.json({ bookId: book.id, duplicate: false });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

function monthKey() {
  return new Date().toISOString().slice(0, 7);
}
