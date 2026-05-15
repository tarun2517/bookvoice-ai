import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().default("file:./dev.db"),
  APP_URL: z.string().url().default("http://localhost:3000"),
  AUTH_MODE: z.enum(["local-dev", "external"]).default("local-dev"),
  STORAGE_ROOT: z.string().default("./storage"),
  MAX_UPLOAD_MB: z.coerce.number().int().positive().default(80),
  PYTHON_WORKER_COMMAND: z.string().default("python worker/run_once.py"),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(60)
});

export const env = envSchema.parse(process.env);
