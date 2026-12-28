// src/modules/files/files.routes.ts
// Menyajikan file (CV, foto profil, logo perusahaan) dari tabel `stored_files` (Neon Postgres)
// ketika mode fallback aktif (tanpa BLOB_READ_WRITE_TOKEN).

import { eq } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { db, schema } from "../../db/index.js";
import { HttpError } from "../../lib/http-error.js";
import { validate } from "../../middlewares/validate.js";

export const filesRouter = Router();

const fileParamsSchema = z.object({
  fileId: z.uuid()
});

filesRouter.get(
  "/:fileId",
  validate({ params: fileParamsSchema }),
  async (req, res, next) => {
    try {
      const { fileId } = req.params as { fileId: string };

      const [file] = await db
        .select()
        .from(schema.storedFiles)
        .where(eq(schema.storedFiles.fileId, fileId));

      if (!file) {
        throw new HttpError(404, "File not found");
      }

      const buffer = Buffer.from(file.dataBase64, "base64");
      const safeHeaderFileName = file.fileName.replace(/["\r\n\\]/g, "_");
      // Lepas CSP ketat helmet (`object-src 'none'`) agar PDF viewer bawaan browser bisa merender PDF inline
      res.removeHeader("Content-Security-Policy");
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
      res.setHeader("Content-Type", file.mimeType);
      res.setHeader("Content-Length", String(buffer.length));
      res.setHeader("Content-Disposition", `inline; filename="${safeHeaderFileName}"`);
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      return res.status(200).send(buffer);
    } catch (error) {
      return next(error);
    }
  }
);
