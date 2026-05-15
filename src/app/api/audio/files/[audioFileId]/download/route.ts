import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/server/services/auth";

export const runtime = "nodejs";

export async function GET(_: Request, context: { params: Promise<{ audioFileId: string }> }) {
  const user = await requireUser();
  const { audioFileId } = await context.params;
  const audio = await db.audioFile.findFirst({
    where: { id: audioFileId, userId: user.id },
    include: { chapter: true }
  });

  if (!audio) {
    return NextResponse.json({ error: "Audio file not found." }, { status: 404 });
  }

  const info = await stat(audio.filePath);
  const stream = createReadStream(audio.filePath);
  const body = new ReadableStream({
    start(controller) {
      stream.on("data", (chunk) => controller.enqueue(chunk));
      stream.on("end", () => controller.close());
      stream.on("error", (error) => controller.error(error));
    },
    cancel() {
      stream.destroy();
    }
  });

  return new Response(body, {
    headers: {
      "Content-Type": audio.mimeType,
      "Content-Length": info.size.toString(),
      "Content-Disposition": `attachment; filename="${audio.chapter.title.replace(/[^a-z0-9]/gi, "_")}.${audio.mimeType === "audio/mpeg" ? "mp3" : "wav"}"`,
      "Cache-Control": "private, max-age=300"
    }
  });
}
