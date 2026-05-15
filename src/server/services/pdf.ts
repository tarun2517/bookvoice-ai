import "server-only";
import crypto from "node:crypto";
import pdf from "pdf-parse";
import { detectChapters } from "@/server/services/chapter-detector";

export async function parsePdf(buffer: Buffer) {
  const hash = crypto.createHash("sha256").update(buffer).digest("hex");
  const parsed = await pdf(buffer);
  const chapters = detectChapters(parsed.text);

  return {
    hash,
    title: parsed.info?.Title?.toString() || "Untitled book",
    author: parsed.info?.Author?.toString() || null,
    pageCount: parsed.numpages || 0,
    chapters
  };
}

export function assertPdfUpload(file: File, maxBytes: number) {
  const isPdfName = file.name.toLowerCase().endsWith(".pdf");
  const isPdfMime = file.type === "application/pdf" || file.type === "application/octet-stream";

  if (!isPdfName || !isPdfMime) {
    throw new Error("Only PDF files are allowed.");
  }

  if (file.size > maxBytes) {
    throw new Error(`PDF is too large. Maximum size is ${Math.round(maxBytes / 1024 / 1024)}MB.`);
  }
}
