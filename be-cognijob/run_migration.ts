import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, ".env") });
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const rawConnectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;

if (!rawConnectionString) {
  console.error("Database connection string (DIRECT_URL / DATABASE_URL) not found in environment variables.");
  process.exit(1);
}

const parsedUrl = new URL(rawConnectionString);
const isLocal = parsedUrl.hostname === "localhost" || parsedUrl.hostname === "127.0.0.1";
parsedUrl.searchParams.delete("sslmode");
parsedUrl.searchParams.delete("channel_binding");

console.log("Connecting to Neon PostgreSQL:", parsedUrl.hostname);

const client = new pg.Client({
  connectionString: parsedUrl.toString(),
  ssl: isLocal ? undefined : { rejectUnauthorized: false }
});

async function run() {
  try {
    await client.connect();
    console.log("Connected successfully. Applying base schema (schema.sql) & incremental migrations...");

    // 1. Jalankan schema.sql penuh (aman karena semua memakai IF NOT EXISTS)
    const schemaPath = path.resolve(__dirname, "schema.sql");
    if (fs.existsSync(schemaPath)) {
      const baseSql = fs.readFileSync(schemaPath, "utf8");
      await client.query(baseSql);
    }

    // 2. Pastikan kolom & tabel tambahan tersedia jika DB berasal dari versi lama
    const incrementalSql = `
      ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'new_applicant';

      ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "first_name" varchar(75);
      ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "last_name" varchar(75);
      ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "location" varchar(150);
      ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "whatsapp_number" varchar(20);

      ALTER TABLE "companies" ADD COLUMN IF NOT EXISTS "website" varchar(255);
      ALTER TABLE "companies" ADD COLUMN IF NOT EXISTS "contact_email" varchar(255);
      ALTER TABLE "companies" ADD COLUMN IF NOT EXISTS "founded_at" date;
      ALTER TABLE "companies" ADD COLUMN IF NOT EXISTS "employee_count" varchar(50);
      ALTER TABLE "companies" ADD COLUMN IF NOT EXISTS "logo_url" text;
      ALTER TABLE "companies" ADD COLUMN IF NOT EXISTS "invite_code" varchar(32) UNIQUE;

      ALTER TABLE "job_listings" ADD COLUMN IF NOT EXISTS "benefits" text;
      ALTER TABLE "job_listings" ADD COLUMN IF NOT EXISTS "skills" text;
      ALTER TABLE "job_listings" ADD COLUMN IF NOT EXISTS "level" varchar(50);

      ALTER TABLE "job_applications" ADD COLUMN IF NOT EXISTS "is_identity_revealed" boolean NOT NULL DEFAULT false;
      ALTER TABLE "job_applications" ADD COLUMN IF NOT EXISTS "identity_revealed_at" timestamptz;
    `;

    await client.query(incrementalSql);
    console.log("Neon PostgreSQL migration completed successfully!");
  } catch (error) {
    console.error("Migration failed:", error);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

run();
