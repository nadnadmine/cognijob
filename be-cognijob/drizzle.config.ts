import path from "node:path";
import dotenv from "dotenv";
import { defineConfig } from "drizzle-kit";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });
dotenv.config({ path: path.resolve(process.cwd(), "../.env") });

function getMigrationUrl(): string {
  const raw = process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "";
  if (!raw) return "";
  try {
    const parsed = new URL(raw);
    parsed.searchParams.delete("channel_binding");
    return parsed.toString();
  } catch {
    return raw;
  }
}

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    // Gunakan DIRECT_URL Neon (non-pooler) untuk DDL/migrations
    url: getMigrationUrl(),
    ssl: { rejectUnauthorized: false } as any
  }
});
