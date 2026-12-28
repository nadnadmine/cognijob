import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

// Prioritas env: process.env (Vercel/CI) > be-cognijob/.env > root monorepo .env
dotenv.config({ path: path.resolve(process.cwd(), ".env") });
dotenv.config({ path: path.resolve(process.cwd(), "../.env") });

const vercelOrigin = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL.replace(/^https?:\/\//, "")}`
  : undefined;

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
  JWT_EXPIRES_IN: z.string().default("1d"),
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  SUPABASE_BUCKET: z.string().min(1).default("cv-files"),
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
