"use client";

import Link from "next/link";
import type { MutableRefObject, ReactNode } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, SkipBack, SkipForward, Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { voiceOptions } from "@/lib/voices";

type Chapter = { id: string; orderIndex: number; title: string; text: string; wordCount: number };
type ReaderBook = { id: string; title: string; chapters: Chapter[] };
type Token = { value: string; start: number; end: number; isWord: boolean; wordIndex: number | null };
type ReaderStatus = "idle" | "playing" | "paused" | "stopped";

const speedOptions = [0.5, 0.75, 1, 1.25, 1.5, 2];

export function SyncedReader({ book, chapterId }: { book: ReaderBook; chapterId: string }) {
  const chapter = book.chapters.find((item) => item.id === chapterId) ?? book.chapters[0];
  const chapterIndex = book.chapters.findIndex((item) => item.id === chapter.id);
  const tokens = useMemo(() => tokenize(chapter.text), [chapter.text]);
  const sentenceStarts = useMemo(() => sentenceStartOffsets(chapter.text), [chapter.text]);
  const [activeChar, setActiveChar] = useState(0);
  const [activeWord, setActiveWord] = useState(0);
  const [status, setStatus] = useState<ReaderStatus>("idle");
  const [speed, setSpeed] = useState(1);
  const [voiceId, setVoiceId] = useState("en-US-JennyNeural");
  const [volume, setVolume] = useState(0.95);
  const [supportMessage, setSupportMessage] = useState<string | null>(null);
  const activeRef = useRef<HTMLSpanElement | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const offsetRef = useRef(0);

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
    };
  }, []);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
  }, [activeWord]);

  function speakFrom(charOffset: number) {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      setSupportMessage("Live reading needs Chrome speech synthesis support.");
      return;
    }

    window.speechSynthesis.cancel();
    offsetRef.current = Math.max(0, Math.min(charOffset, chapter.text.length - 1));
    const text = chapter.text.slice(offsetRef.current);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = speed;
    utterance.volume = volume;
    utterance.pitch = voiceId.includes("Guy") || voiceId.includes("male") ? 0.86 : 1.02;
    utterance.voice = chooseBrowserVoice(voiceId);

    utterance.onstart = () => setStatus("playing");
    utterance.onpause = () => setStatus("paused");
    utterance.onresume = () => setStatus("playing");
    utterance.onend = () => setStatus("idle");
    utterance.onerror = () => {
      setStatus("stopped");
      setSupportMessage("This browser voice failed. Try another voice or refresh the page.");
    };
    utterance.onboundary = (event) => {
      if (event.name !== "word" && event.name !== "sentence") return;
      const nextChar = offsetRef.current + event.charIndex;
      setActiveChar(nextChar);
      setActiveWord(wordIndexAt(tokens, nextChar));
    };

    utteranceRef.current = utterance;
    setActiveChar(offsetRef.current);
    setActiveWord(wordIndexAt(tokens, offsetRef.current));
    window.speechSynthesis.speak(utterance);
  }

  function play() {
    if (status === "paused") {
      window.speechSynthesis.resume();
      setStatus("playing");
      return;
    }
    speakFrom(activeChar);
  }

  function pause() {
    window.speechSynthesis.pause();
    setStatus("paused");
  }

  function stop() {
    window.speechSynthesis.cancel();
    setStatus("stopped");
  }

  function restart() {
    speakFrom(0);
  }

  function jumpWords(delta: number) {
    const targetWord = Math.max(0, Math.min(activeWord + delta, tokens.filter((token) => token.isWord).length - 1));
    const token = tokens.find((item) => item.wordIndex === targetWord);
    if (token) speakFrom(token.start);
  }

  function jumpSentence(delta: number) {
    const current = currentSentenceIndex(sentenceStarts, activeChar);
    const target = Math.max(0, Math.min(current + delta, sentenceStarts.length - 1));
    speakFrom(sentenceStarts[target] ?? 0);
  }

  function updateSpeed(nextSpeed: number) {
    setSpeed(nextSpeed);
    if (status === "playing") {
      window.speechSynthesis.cancel();
      window.setTimeout(() => speakFrom(activeChar), 80);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[300px_1fr]">
      <aside className="border-r border-white/10 bg-ink/72 p-5 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3">
          <Link href={`/books/${book.id}`} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-cyan">
            <ChevronLeft className="h-4 w-4" />
            Workspace
          </Link>
          <ThemeToggle />
        </div>
        <h1 className="mt-8 text-xl font-black">{book.title}</h1>
        <p className="mt-2 text-sm text-slate-400">Live synced reading mode</p>
        <nav className="mt-8 space-y-2">
          {book.chapters.map((item) => (
            <Link
              key={item.id}
              href={`/books/${book.id}/read/${item.id}`}
              className={`block rounded-xl border px-3 py-3 text-sm transition ${
                item.id === chapter.id ? "border-cyan/50 bg-cyan/10 text-cyan" : "border-white/8 bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              <span className="block font-semibold">Part {item.orderIndex}</span>
              <span className="mt-1 line-clamp-2 text-xs text-slate-400">{item.title}</span>
            </Link>
          ))}
        </nav>
      </aside>

      <main className="relative flex min-h-screen flex-col">
        <div className="sticky top-0 z-20 border-b border-white/10 bg-ink/72 px-5 py-4 backdrop-blur-xl">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan">Reading now</p>
              <h2 className="mt-1 text-xl font-black">{chapter.title}</h2>
            </div>
            <div className="flex items-center gap-2">
              {chapterIndex > 0 ? (
                <Link href={`/books/${book.id}/read/${book.chapters[chapterIndex - 1].id}`} className="rounded-xl border border-white/10 p-2 hover:bg-white/8" title="Previous chapter">
                  <ChevronLeft className="h-4 w-4" />
                </Link>
              ) : null}
              {chapterIndex < book.chapters.length - 1 ? (
                <Link href={`/books/${book.id}/read/${book.chapters[chapterIndex + 1].id}`} className="rounded-xl border border-white/10 p-2 hover:bg-white/8" title="Next chapter">
                  <ChevronRight className="h-4 w-4" />
                </Link>
              ) : null}
            </div>
          </div>
        </div>

        <article className="mx-auto w-full max-w-5xl flex-1 px-5 pb-40 pt-10">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl px-6 py-8 md:px-12 md:py-12">
            <div className="mx-auto max-w-3xl text-[1.08rem] leading-9 text-slate-200 md:text-xl md:leading-10">
              <HighlightRenderer tokens={tokens} activeWord={activeWord} activeRef={activeRef} />
            </div>
          </motion.div>
        </article>

        <div className="fixed bottom-4 left-4 right-4 z-30 lg:left-[320px]">
          <div className="mx-auto max-w-5xl rounded-2xl border border-white/10 bg-ink/88 p-4 shadow-soft backdrop-blur-xl">
            <AnimatePresence>
              {supportMessage ? (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mb-3 rounded-xl bg-violet/10 px-3 py-2 text-sm text-slate-300">
                  {supportMessage}
                </motion.p>
              ) : null}
            </AnimatePresence>
            <div className="flex flex-wrap items-center gap-3">
              <PlayerIcon onClick={restart} title="Restart">
                <RotateCcw className="h-4 w-4" />
              </PlayerIcon>
              <PlayerIcon onClick={() => jumpWords(-20)} title="Skip backward">
                <SkipBack className="h-4 w-4" />
              </PlayerIcon>
              <Button className="h-12 w-12 rounded-full p-0" onClick={status === "playing" ? pause : play}>
                {status === "playing" ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
              </Button>
              <PlayerIcon onClick={stop} title="Stop">
                <Square className="h-4 w-4" />
              </PlayerIcon>
              <PlayerIcon onClick={() => jumpWords(20)} title="Skip forward">
                <SkipForward className="h-4 w-4" />
              </PlayerIcon>
              <PlayerIcon onClick={() => jumpSentence(-1)} title="Previous sentence">
                <ChevronLeft className="h-4 w-4" />
              </PlayerIcon>
              <PlayerIcon onClick={() => jumpSentence(1)} title="Next sentence">
                <ChevronRight className="h-4 w-4" />
              </PlayerIcon>

              <select value={speed} onChange={(event) => updateSpeed(Number(event.target.value))} className="h-10 rounded-xl border border-white/10 bg-ink px-3 text-sm">
                {speedOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}x
                  </option>
                ))}
              </select>
              <select value={voiceId} onChange={(event) => setVoiceId(event.target.value)} className="h-10 min-w-48 rounded-xl border border-white/10 bg-ink px-3 text-sm">
                {voiceOptions.map((voice) => (
                  <option key={voice.id} value={voice.id}>
                    {voice.label}
                  </option>
                ))}
              </select>
              <label className="ml-auto flex items-center gap-2 text-sm text-slate-400">
                <Volume2 className="h-4 w-4" />
                <input type="range" min="0" max="1" step="0.05" value={volume} onChange={(event) => setVolume(Number(event.target.value))} />
              </label>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function HighlightRenderer({
  tokens,
  activeWord,
  activeRef
}: {
  tokens: Token[];
  activeWord: number;
  activeRef: MutableRefObject<HTMLSpanElement | null>;
}) {
  return (
    <p>
      {tokens.map((token, index) => {
        if (!token.isWord || token.wordIndex === null) {
          return <span key={index}>{token.value}</span>;
        }
        const isActive = token.wordIndex === activeWord;
        const isRead = token.wordIndex < activeWord;
        return (
          <span
            key={index}
            ref={isActive ? activeRef : undefined}
            className={`rounded-md px-0.5 transition-colors duration-150 ${
              isActive ? "bg-cyan text-ink shadow-glow" : isRead ? "text-slate-500" : "text-slate-200"
            }`}
          >
            {token.value}
          </span>
        );
      })}
    </p>
  );
}

function PlayerIcon({ children, title, onClick }: { children: ReactNode; title: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} title={title} className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/8 transition hover:bg-white/15">
      {children}
    </button>
  );
}

function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  let wordIndex = 0;
  for (const match of text.matchAll(/\S+|\s+/g)) {
    const value = match[0];
    const start = match.index ?? 0;
    const isWord = /\S/.test(value);
    tokens.push({
      value,
      start,
      end: start + value.length,
      isWord,
      wordIndex: isWord ? wordIndex : null
    });
    if (isWord) wordIndex += 1;
  }
  return tokens;
}

function wordIndexAt(tokens: Token[], charIndex: number) {
  const token = tokens.find((item) => item.isWord && item.start <= charIndex && item.end >= charIndex);
  if (token?.wordIndex !== null && token?.wordIndex !== undefined) return token.wordIndex;
  const next = tokens.find((item) => item.isWord && item.start >= charIndex);
  return next?.wordIndex ?? 0;
}

function sentenceStartOffsets(text: string) {
  const offsets = [0];
  for (const match of text.matchAll(/[.!?]\s+/g)) {
    offsets.push((match.index ?? 0) + match[0].length);
  }
  return offsets;
}

function currentSentenceIndex(starts: number[], activeChar: number) {
  let current = 0;
  for (let index = 0; index < starts.length; index += 1) {
    if (starts[index] <= activeChar) current = index;
  }
  return current;
}

function chooseBrowserVoice(voiceId: string) {
  const voices = window.speechSynthesis.getVoices();
  const desired = browserVoiceAliases(voiceId);
  return (
    desired.map((alias) => voices.find((voice) => `${voice.name} ${voice.voiceURI} ${voice.lang}`.toLowerCase().includes(alias))).find(Boolean) ??
    voices.find((voice) => voice.lang.toLowerCase().startsWith("en") && /female|jenny|aria|zira|sonia/i.test(voice.name)) ??
    voices.find((voice) => voice.lang.toLowerCase().startsWith("en")) ??
    null
  );
}

function browserVoiceAliases(voiceId: string) {
  const lower = voiceId.toLowerCase();
  if (lower.includes("jenny")) return ["jenny", "zira", "female"];
  if (lower.includes("aria")) return ["aria", "jenny", "zira", "female"];
  if (lower.includes("sonia")) return ["sonia", "hazel", "female"];
  if (lower.includes("swara")) return ["swara", "hindi", "hi-in", "female"];
  if (lower.includes("guy") || lower.includes("male")) return ["guy", "david", "male"];
  return ["jenny", "zira", "female"];
}
