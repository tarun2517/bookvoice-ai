import { notFound } from "next/navigation";
import { SyncedReader } from "@/components/books/synced-reader";
import { db } from "@/lib/db";
import { requireUser } from "@/server/services/auth";

export const dynamic = "force-dynamic";

export default async function ReaderPage({ params }: { params: Promise<{ bookId: string; chapterId: string }> }) {
  const user = await requireUser();
  const { bookId, chapterId } = await params;
  const book = await db.book.findFirst({
    where: { id: bookId, userId: user.id },
    include: {
      chapters: {
        orderBy: { orderIndex: "asc" },
        select: { id: true, orderIndex: true, title: true, text: true, wordCount: true }
      }
    }
  });

  if (!book || book.chapters.length === 0) notFound();

  return <SyncedReader book={book} chapterId={chapterId} />;
}
