import { z } from "zod";
import { supportedVoiceIds } from "@/lib/voices";

export const audioRequestSchema = z.object({
  chapterIds: z.array(z.string().min(1)).min(1),
  voiceId: z.enum(supportedVoiceIds).default("en-US-JennyNeural"),
  speed: z.number().min(0.7).max(1.4).default(1)
});
