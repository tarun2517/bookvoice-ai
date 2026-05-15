import Link from "next/link";
import { ArrowRight, BookOpen, Brain, Download, Headphones, Layers, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ThemeToggle } from "@/components/layout/theme-toggle";

const features = [
  { icon: Layers, title: "Chapter-wise generation", body: "Select one part, a batch, or the full book without wasting audio time." },
  { icon: Headphones, title: "Local free TTS first", body: "Offline voice workflow today, premium voice providers later." },
  { icon: Brain, title: "Study mode ready", body: "Schema and services are prepared for summaries, tutor chat, flashcards, and quizzes." },
  { icon: ShieldCheck, title: "Private by design", body: "Per-user library, file validation, quota hooks, and signed-download-ready storage." }
];

export default function LandingPage() {
  return (
    <main className="min-h-screen px-5 py-5">
      <nav className="mx-auto flex max-w-7xl items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur">
        <Link href="/" className="flex items-center gap-3 font-bold">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-ink">
            <Headphones className="h-5 w-5" />
          </span>
          BookVoice AI
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/dashboard">
            <Button className="h-10">Open app</Button>
          </Link>
        </div>
      </nav>

      <section className="mx-auto grid min-h-[78vh] max-w-7xl items-center gap-10 py-16 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <div className="mb-6 inline-flex rounded-full border border-cyan/30 bg-cyan/10 px-3 py-1 text-sm text-cyan">
            Free local audiobook generation for students
          </div>
          <h1 className="max-w-4xl text-5xl font-black leading-[1.02] tracking-normal text-white md:text-7xl">
            Turn heavy PDF books into calm chapter audio.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
            Upload a textbook, review detected chapters, generate only what you need, and download listening-ready audio for revision sessions.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/upload">
              <Button>
                Start converting <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/dashboard" className="inline-flex h-11 items-center rounded-xl border border-white/10 px-4 text-sm font-semibold text-white hover:bg-white/8">
              View dashboard
            </Link>
          </div>
        </div>
        <div className="glass relative overflow-hidden rounded-3xl p-6">
          <div className="absolute inset-x-8 top-8 h-32 rounded-full bg-violet/30 blur-3xl" />
          <div className="relative space-y-4">
            <div className="rounded-2xl bg-white/8 p-4">
              <div className="flex items-center gap-3">
                <BookOpen className="h-5 w-5 text-cyan" />
                <span className="font-semibold">Organic Chemistry.pdf</span>
              </div>
              <div className="mt-4 space-y-3">
                {["Chapter 1: Structure", "Chapter 2: Bonding", "Chapter 3: Reactions"].map((item, index) => (
                  <div key={item} className="flex items-center justify-between rounded-xl bg-ink/60 px-4 py-3">
                    <span className="text-sm">{item}</span>
                    <span className="text-xs text-slate-400">{index === 1 ? "Audio ready" : "Detected"}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {["2.4h saved", "12 parts", "Free voice"].map((item) => (
                <div key={item} className="rounded-2xl border border-white/10 bg-white/5 p-4 text-center text-sm font-semibold">
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-4 pb-16 md:grid-cols-4">
        {features.map((feature) => (
          <Card key={feature.title}>
            <feature.icon className="h-5 w-5 text-cyan" />
            <h3 className="mt-4 font-bold">{feature.title}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-400">{feature.body}</p>
          </Card>
        ))}
      </section>
    </main>
  );
}
