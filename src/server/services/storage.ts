import "server-only";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "@/lib/env";

export function storagePath(...parts: string[]) {
  return path.resolve(process.cwd(), env.STORAGE_ROOT, ...parts);
}

export async function ensureStorage() {
  await mkdir(storagePath("uploads"), { recursive: true });
  await mkdir(storagePath("audio"), { recursive: true });
}

export async function saveUpload(bookId: string, originalName: string, buffer: Buffer) {
  await ensureStorage();
  const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const filePath = storagePath("uploads", `${bookId}-${safeName}`);
  await writeFile(filePath, buffer);
  return filePath;
}

export async function readStoredFile(filePath: string) {
  return readFile(filePath);
}

export async function fileSize(filePath: string) {
  const info = await stat(filePath);
  return info.size;
}
