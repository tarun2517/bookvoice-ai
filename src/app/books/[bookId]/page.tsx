import { notFound } from "next/navigation";
import { BookWorkspace } from "@/components/books/book-workspace";
import { db } from "@/lib/db";
import { requireUser } from "@/server/services/auth";

export default async function BookPage({ params }: { params: Promise<{ bookId: string }> }) {
  const user = await requireUser();
  const { bookId } = await params;
  const book = await db.book.findFirst({
    where: { id: bookId, userId: user.id },
    include: {
      chapters: {
        orderBy: { orderIndex: "asc" },
        include: { audioFiles: { orderBy: { createdAt: "desc" }, take: 1 } }
      }
    }
  });

  if (!book) notFound();

  return <BookWorkspace book={book} />;
}
