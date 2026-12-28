import path from "node:path";
import pg from "pg";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });
dotenv.config({ path: path.resolve(process.cwd(), "../.env") });

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;

if (!connectionString) {
  console.error("Database connection string not found in environment variables.");
  process.exit(1);
}

console.log("Connecting to database:", connectionString.split("@")[1]);

const client = new pg.Client({
  connectionString,
  ssl: { rejectUnauthorized: false }
});

async function run() {
  try {
    await client.connect();
    console.log("Connected successfully. Running migration SQL...");

    const sql = `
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

      CREATE TABLE IF NOT EXISTS "company_follows" (
        "follow_id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "company_id" uuid NOT NULL REFERENCES "companies"("company_id") ON DELETE CASCADE,
        "user_id" uuid NOT NULL REFERENCES "users"("user_id") ON DELETE CASCADE,
        "followed_at" timestamptz NOT NULL DEFAULT NOW(),
        CONSTRAINT "uq_user_company_follow" UNIQUE ("company_id", "user_id")
      );

      CREATE TABLE IF NOT EXISTS "recruiter_preferences" (
        "preference_id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL UNIQUE REFERENCES "users"("user_id") ON DELETE CASCADE,
        "notification_new_applicants" boolean NOT NULL DEFAULT true,
        "notification_marketing" boolean NOT NULL DEFAULT false,
        "updated_at" timestamptz NOT NULL DEFAULT NOW()
      );
    `;

    await client.query(sql);
    console.log("Migration executed successfully!");
  } catch (error) {
    console.error("Migration failed:", error);
  } finally {
    await client.end();
  }
}

run();
