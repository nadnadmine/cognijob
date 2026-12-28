import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

// Prioritas env: process.env (Vercel/CI) > be-cognijob/.env > root monorepo .env
dotenv.config({ path: path.resolve(process.cwd(), ".env") });
dotenv.config({ path: path.resolve(process.cwd(), "../.env") });

const rawVercelHost =
  process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
const vercelOrigin = rawVercelHost
  ? `https://${rawVercelHost.replace(/^https?:\/\//, "")}`
  : undefined;

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL (Neon PostgreSQL) is required"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
  JWT_EXPIRES_IN: z.string().default("1d"),
  // Opsional: jika diisi, upload file (CV, foto, logo) menggunakan Vercel Blob CDN.
  // Jika kosong, otomatis fallback tersimpan di tabel `stored_files` Neon PostgreSQL.
  BLOB_READ_WRITE_TOKEN: z.string().optional(),
  APP_BASE_URL: z
    .string()
    .url()
    .default(vercelOrigin ? `${vercelOrigin}/api` : "http://localhost:3000"),
  FRONTEND_URL: z
    .string()
    .url()
    .default(vercelOrigin ?? "http://localhost:5173")
});

export const env = envSchema.parse(process.env);
