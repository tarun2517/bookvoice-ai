import Link from "next/link";
import { Clock, Download, Headphones, Library, WandSparkles } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { UploadCard } from "@/components/dashboard/upload-card";
import { Card } from "@/components/ui/card";
import { db } from "@/lib/db";
import { readingMinutes } from "@/lib/utils";
import { requireUser } from "@/server/services/auth";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();
  const books = await db.book.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    take: 6,
    include: { chapters: true, audioJobs: true }
  });
  const totalChapters = books.reduce((sum, book) => sum + book.chapters.length, 0);
  const readyJobs = books.reduce((sum, book) => sum + book.audioJobs.filter((job) => job.status === "COMPLETED").length, 0);

  return (
    <AppShell>
      <div className="px-5 py-6 lg:px-10">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-medium text-cyan">Good focus session, {user.name ?? "Student"}</p>
            <h1 className="mt-2 text-4xl font-black">Your audio study desk</h1>
          </div>
          <Link href="/upload" className="inline-flex h-11 items-center justify-center rounded-xl bg-white px-4 text-sm font-bold text-ink hover:bg-cyan">
            New book
          </Link>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-[1.4fr_0.8fr]">
          <UploadCard />
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
            <Metric icon={Library} label="Books" value={books.length.toString()} />
            <Metric icon={WandSparkles} label="Chapters" value={totalChapters.toString()} />
            <Metric icon={Headphones} label="Audio jobs" value={readyJobs.toString()} />
          </div>
        </div>

        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold">Recent books</h2>
            <span className="text-sm text-slate-400">Library system foundation</span>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {books.map((book) => {
              const words = book.chapters.reduce((sum, chapter) => sum + chapter.wordCount, 0);
              return (
                <Link key={book.id} href={`/books/${book.id}`}>
                  <Card className="h-full transition hover:-translate-y-1 hover:border-cyan/40">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="line-clamp-2 font-bold">{book.title}</h3>
                        <p className="mt-2 text-xs text-slate-500">{book.originalName}</p>
                      </div>
                      <span className="rounded-full bg-mint/10 px-2 py-1 text-xs text-mint">{book.status}</span>
                    </div>
                    <div className="mt-5 grid grid-cols-3 gap-2 text-xs text-slate-400">
                      <span className="rounded-xl bg-white/5 p-3">{book.chapters.length} parts</span>
                      <span className="rounded-xl bg-white/5 p-3">{book.pageCount} pages</span>
                      <span className="rounded-xl bg-white/5 p-3">{readingMinutes(words)} min</span>
                    </div>
                  </Card>
                </Link>
              );
            })}
            {books.length === 0 ? (
              <Card className="md:col-span-2 xl:col-span-3">
                <p className="text-sm text-slate-400">No books yet. Upload your first PDF and BookVoice will build the chapter workspace.</p>
              </Card>
            ) : null}
          </div>
        </section>
      </div>
    </AppShell>
  );
}

function Metric({ icon: Icon, label, value }: { icon: typeof Clock; label: string; value: string }) {
  return (
    <Card>
      <Icon className="h-5 w-5 text-cyan" />
      <p className="mt-4 text-3xl font-black">{value}</p>
      <p className="mt-1 text-sm text-slate-400">{label}</p>
    </Card>
  );
}
