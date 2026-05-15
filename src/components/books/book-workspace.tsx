"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BookOpen, Download, Loader2, Play, Save, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { readingMinutes } from "@/lib/utils";
import { voiceOptions } from "@/lib/voices";

type AudioFile = { id: string; mimeType: string };
type Chapter = {
  id: string;
  orderIndex: number;
  title: string;
  text: string;
  wordCount: number;
  confidence: number;
  audioFiles: AudioFile[];
};
type Book = { id: string; title: string; chapters: Chapter[] };

export function BookWorkspace({ book }: { book: Book }) {
  const [chapters, setChapters] = useState(book.chapters);
  const [activeId, setActiveId] = useState(book.chapters[0]?.id ?? "");
  const [selected, setSelected] = useState<Set<string>>(new Set(book.chapters[0] ? [book.chapters[0].id] : []));
  const [voiceId, setVoiceId] = useState("en-US-JennyNeural");
  const [jobStatus, setJobStatus] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const active = chapters.find((chapter) => chapter.id === activeId) ?? chapters[0];
  const selectedCount = selected.size;
  const selectedWords = useMemo(
    () => chapters.filter((chapter) => selected.has(chapter.id)).reduce((sum, chapter) => sum + chapter.wordCount, 0),
    [chapters, selected]
  );

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function generateAudio() {
    if (selected.size === 0) return;
    setJobStatus("Queued");
    const response = await fetch(`/api/books/${book.id}/audio`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chapterIds: [...selected], voiceId, speed: 1 })
    });
    const data = (await response.json()) as { jobId?: string; error?: string };
    if (!response.ok || !data.jobId) {
      setJobStatus(data.error ?? "Failed");
      return;
    }
    await poll(data.jobId);
  }

  async function saveChapters() {
    setSaveStatus("Saving...");
    const response = await fetch(`/api/books/${book.id}/chapters`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chapters: chapters.map((chapter) => ({ id: chapter.id, title: chapter.title, text: chapter.text }))
      })
    });
    setSaveStatus(response.ok ? "Saved" : "Could not save changes");
  }

  async function poll(jobId: string) {
    for (let i = 0; i < 120; i += 1) {
      const response = await fetch(`/api/audio/jobs/${jobId}`);
      const data = await response.json();
      setJobStatus(`${data.job.status} ${data.job.progress}%`);
      if (data.job.status === "COMPLETED" || data.job.status === "FAILED") {
        window.location.reload();
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
  }

  return (
    <div className="grid min-h-screen gap-4 p-4 lg:grid-cols-[330px_1fr_330px] lg:p-6">
      <Card className="overflow-hidden p-0">
        <div className="border-b border-white/10 p-5">
          <h2 className="font-bold">Detected chapters</h2>
          <p className="mt-1 text-xs text-slate-400">Select the parts you want to convert.</p>
        </div>
        <div className="max-h-[calc(100vh-120px)] overflow-auto p-3">
          {chapters.map((chapter) => (
            <button
              key={chapter.id}
              onClick={() => setActiveId(chapter.id)}
              className={`mb-2 w-full rounded-xl border p-3 text-left transition ${
                activeId === chapter.id ? "border-cyan/50 bg-cyan/10" : "border-white/8 bg-white/5 hover:bg-white/8"
              }`}
            >
              <div className="flex items-start gap-3">
                <input type="checkbox" checked={selected.has(chapter.id)} onChange={() => toggle(chapter.id)} onClick={(event) => event.stopPropagation()} />
                <div className="min-w-0">
                  <p className="line-clamp-2 text-sm font-semibold">{chapter.title}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {chapter.wordCount} words - {Math.round(chapter.confidence * 100)}% confidence
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </Card>

      <Card className="flex min-h-[70vh] flex-col">
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 md:flex-row md:items-start">
          <div>
            <p className="text-sm text-cyan">Book workspace</p>
            <h1 className="mt-1 text-3xl font-black">{book.title}</h1>
          </div>
          <div className="flex gap-2">
            {active ? (
              <Link href={`/books/${book.id}/read/${active.id}`} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/10 px-4 text-sm font-semibold text-white transition hover:bg-white/15">
                <BookOpen className="h-4 w-4" />
                Read live
              </Link>
            ) : null}
            <Button className="bg-cyan text-ink hover:bg-white" onClick={() => void saveChapters()}>
              <Save className="h-4 w-4" />
              Save
            </Button>
            <Button className="bg-white/10 text-white hover:bg-white/15" onClick={() => setSelected(new Set(chapters.map((chapter) => chapter.id)))}>
              Select all
            </Button>
            <Button className="bg-white/10 text-white hover:bg-white/15" onClick={() => setSelected(new Set())}>
              Clear
            </Button>
          </div>
        </div>

        {active ? (
          <div className="grid flex-1 gap-5 pt-5">
            {saveStatus ? <p className="rounded-xl bg-white/5 px-4 py-2 text-sm text-slate-300">{saveStatus}</p> : null}
            <input
              value={active.title}
              onChange={(event) =>
                setChapters((current) => current.map((chapter) => (chapter.id === active.id ? { ...chapter, title: event.target.value } : chapter)))
              }
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-xl font-bold outline-none focus:border-cyan/50"
            />
            <textarea
              value={active.text}
              onChange={(event) =>
                setChapters((current) => current.map((chapter) => (chapter.id === active.id ? { ...chapter, text: event.target.value } : chapter)))
              }
              className="min-h-[52vh] w-full resize-none rounded-xl border border-white/10 bg-ink/50 p-5 text-sm leading-7 text-slate-200 outline-none focus:border-cyan/50"
            />
          </div>
        ) : null}
      </Card>

      <Card>
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan/15 text-cyan">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-bold">Audio studio</h2>
            <p className="text-xs text-slate-400">Free local engine</p>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          <label className="block text-sm font-semibold">Voice</label>
          <select value={voiceId} onChange={(event) => setVoiceId(event.target.value)} className="w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-sm">
            {voiceOptions.map((voice) => (
              <option key={voice.id} value={voice.id}>
                {voice.label}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-white/5 p-4">
              <p className="text-2xl font-black">{selectedCount}</p>
              <p className="text-xs text-slate-400">selected</p>
            </div>
            <div className="rounded-xl bg-white/5 p-4">
              <p className="text-2xl font-black">{readingMinutes(selectedWords)}</p>
              <p className="text-xs text-slate-400">est. min</p>
            </div>
          </div>

          <Button className="w-full" disabled={selectedCount === 0 || jobStatus?.includes("PROCESSING")} onClick={() => void generateAudio()}>
            {jobStatus?.includes("PROCESSING") || jobStatus === "Queued" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            Generate selected
          </Button>
          {jobStatus ? <p className="rounded-xl bg-white/5 p-3 text-sm text-slate-300">{jobStatus}</p> : null}

          <div className="border-t border-white/10 pt-5">
            <h3 className="mb-3 text-sm font-bold">Ready downloads</h3>
            <div className="space-y-2">
              {chapters.flatMap((chapter) =>
                chapter.audioFiles.map((file) => (
                  <a
                    key={file.id}
                    href={`/api/audio/files/${file.id}/download`}
                    className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-3 text-sm hover:bg-white/8"
                  >
                    <span className="line-clamp-1">{chapter.title}</span>
                    <Download className="h-4 w-4 text-cyan" />
                  </a>
                ))
              )}
              {chapters.every((chapter) => chapter.audioFiles.length === 0) ? (
                <p className="rounded-xl bg-white/5 p-3 text-sm text-slate-500">Generated audio appears here.</p>
              ) : null}
            </div>
          </div>

          <div className="rounded-xl border border-violet/25 bg-violet/10 p-4 text-xs leading-5 text-slate-300">
            Reading Mode, sentence highlighting, AI tutor, quotas, and premium TTS providers are supported by the data model and service boundaries.
          </div>
        </div>
      </Card>
    </div>
  );
}
