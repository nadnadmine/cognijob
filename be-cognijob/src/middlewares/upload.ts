// src/middlewares/upload.ts
// Middleware untuk menangani file upload menggunakan multer dengan memory storage & limit 5 MB.

import multer from "multer";

const storage = multer.memoryStorage();

export const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // Maksimal 5 MB
  },
});
