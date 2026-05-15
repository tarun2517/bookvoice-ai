import "server-only";
import { spawn } from "node:child_process";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

export async function enqueueAudioJob(input: {
  userId: string;
  bookId: string;
  chapterIds: string[];
  voiceId: string;
  speed: number;
}) {
  const job = await db.audioJob.create({
    data: {
      userId: input.userId,
      bookId: input.bookId,
      voiceId: input.voiceId,
      speed: input.speed,
      chapters: {
        create: input.chapterIds.map((chapterId) => ({ chapterId }))
      }
    },
    include: { chapters: true }
  });

  kickWorker(job.id);
  return job;
}

function kickWorker(jobId: string) {
  const [command, ...args] = env.PYTHON_WORKER_COMMAND.split(" ");
  const child = spawn(command, [...args, "--job-id", jobId], {
    cwd: process.cwd(),
    detached: true,
    stdio: "ignore",
    shell: process.platform === "win32"
  });
  child.unref();
}
