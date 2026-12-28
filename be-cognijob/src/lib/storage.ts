// src/lib/storage.ts
// Dual-mode File Storage tanpa Supabase:
// 1. Jika BLOB_READ_WRITE_TOKEN tersedia → upload ke Vercel Blob CDN.
// 2. Jika tidak tersedia → simpan langsung di tabel `stored_files` (Neon PostgreSQL)
//    dan sajikan lewat GET /api/files/:fileId.

import { del, put } from "@vercel/blob";
import { eq } from "drizzle-orm";
import type { Request } from "express";
import { env } from "../config/env.js";
import { db, schema } from "../db/index.js";

export interface UploadFileInput {
  folder: "cv" | "profile-photos" | "company-logos";
  fileName: string;
  buffer: Buffer;
  contentType: string;
  origin?: string;
}

export interface UploadFileResult {
  url: string;
  storagePath: string;
}

const STORED_FILE_URL_REGEX = /\/(?:api\/)?files\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

const sanitizeFileName = (name: string) =>
  name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 180) || "file";

export const getRequestOrigin = (req?: Pick<Request, "headers" | "protocol">): string => {
  if (req) {
    const forwardedHost = req.headers["x-forwarded-host"];
    const host = (Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost) || req.headers.host;
    if (host) {
      const forwardedProto = req.headers["x-forwarded-proto"];
      const proto =
        (Array.isArray(forwardedProto) ? forwardedProto[0] : forwardedProto)?.split(",")[0]?.trim() ||
        req.protocol ||
        (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
      return `${proto}://${host.split(",")[0].trim()}`;
    }
  }
  return env.APP_BASE_URL.replace(/\/api\/?$/, "").replace(/\/$/, "");
};

export const normalizeStoredFileUrl = (
  url: string | null | undefined,
  req?: Pick<Request, "headers" | "protocol">
): string | null => {
  if (!url) return null;
  const match = url.match(STORED_FILE_URL_REGEX);
  if (!match) return url;
  const origin = getRequestOrigin(req);
  return `${origin}/api/files/${match[1]}`;
};

export const uploadFile = async (input: UploadFileInput): Promise<UploadFileResult> => {
  const safeName = sanitizeFileName(input.fileName);

  // Mode 1: Vercel Blob (rekomendasi untuk production Vercel)
  if (env.BLOB_READ_WRITE_TOKEN) {
    const pathname = `${input.folder}/${Date.now()}-${safeName}`;
    const blob = await put(pathname, input.buffer, {
      access: "public",
      contentType: input.contentType,
      token: env.BLOB_READ_WRITE_TOKEN
    });

    return {
      url: blob.url,
      storagePath: blob.url
    };
  }

  // Mode 2: Fallback Neon PostgreSQL (`stored_files`) — zero external config
  const [saved] = await db
    .insert(schema.storedFiles)
    .values({
      folder: input.folder,
      fileName: safeName,
      mimeType: input.contentType,
      fileSize: input.buffer.length,
      dataBase64: input.buffer.toString("base64")
    })
    .returning({ fileId: schema.storedFiles.fileId });

  const baseUrl = (input.origin || env.APP_BASE_URL).replace(/\/$/, "");
  const filesPrefix = baseUrl.endsWith("/api") ? baseUrl : `${baseUrl}/api`;

  return {
    url: `${filesPrefix}/files/${saved.fileId}`,
    storagePath: `db:${saved.fileId}`
  };
};

export const deleteFile = async (storagePathOrUrl?: string | null): Promise<void> => {
  if (!storagePathOrUrl) return;

  try {
    if (storagePathOrUrl.startsWith("db:")) {
      const fileId = storagePathOrUrl.slice(3);
      if (fileId) {
        await db.delete(schema.storedFiles).where(eq(schema.storedFiles.fileId, fileId));
      }
      return;
    }

    const storedMatch = storagePathOrUrl.match(STORED_FILE_URL_REGEX);
    if (storedMatch) {
      await db.delete(schema.storedFiles).where(eq(schema.storedFiles.fileId, storedMatch[1]));
      return;
    }

    if (storagePathOrUrl.startsWith("http") && env.BLOB_READ_WRITE_TOKEN) {
      await del(storagePathOrUrl, { token: env.BLOB_READ_WRITE_TOKEN });
    }
  } catch (err) {
    console.warn("[Storage] Failed to delete file:", err);
  }
};
