"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function UploadCard() {
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [status, setStatus] = useState("Drop a PDF book to begin");
  const [busy, setBusy] = useState(false);

  async function upload(file: File) {
    setBusy(true);
    setStatus("Reading PDF and detecting chapters...");
    const body = new FormData();
    body.append("file", file);
    const response = await fetch("/api/books/upload", { method: "POST", body });
    const data = (await response.json()) as { bookId?: string; error?: string };

    if (!response.ok || !data.bookId) {
      setStatus(data.error ?? "Upload failed");
      setBusy(false);
      return;
    }

    setStatus("Book ready. Opening chapter workspace...");
    router.push(`/books/${data.bookId}`);
  }

  return (
    <Card
      className="relative overflow-hidden"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const file = event.dataTransfer.files?.[0];
        if (file) void upload(file);
      }}
    >
      <motion.div
        className="absolute right-6 top-6 h-28 w-28 rounded-full bg-cyan/20 blur-3xl"
        animate={{ scale: [1, 1.18, 1], opacity: [0.4, 0.8, 0.4] }}
        transition={{ duration: 3, repeat: Infinity }}
      />
      <div className="relative flex flex-col gap-5">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-ink">
          <UploadCloud className="h-7 w-7" />
        </div>
        <div>
          <h2 className="text-2xl font-bold">Upload a PDF book</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
            BookVoice extracts chapters automatically, lets you correct them, then generates audio only for the parts you choose.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button disabled={busy} onClick={() => inputRef.current?.click()}>
            {busy ? "Processing..." : "Choose PDF"}
          </Button>
          <span className="text-sm text-slate-400">{status}</span>
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void upload(file);
            }}
          />
        </div>
      </div>
    </Card>
  );
}
