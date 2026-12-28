import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "../config/env.js";
import * as schema from "./schema.js";

const databaseUrl = new URL(env.DATABASE_URL);
const sslMode = databaseUrl.searchParams.get("sslmode");
const isNeonHost = databaseUrl.hostname.includes("neon.tech");
const shouldUseSsl =
  isNeonHost ||
  sslMode === "require" ||
  sslMode === "verify-full" ||
  sslMode === "verify-ca";

// Bersihkan parameter SSL/channel_binding dari query agar tidak bentrok dengan config ssl pg.Pool
databaseUrl.searchParams.delete("sslmode");
databaseUrl.searchParams.delete("channel_binding");

export const pool = new Pool({
  connectionString: databaseUrl.toString(),
  max: process.env.VERCEL === "1" ? 5 : 10,
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 10_000,
  ssl: shouldUseSsl
    ? {
        rejectUnauthorized: false
      }
    : undefined
});

export const db = drizzle(pool, { schema });

export { schema };
