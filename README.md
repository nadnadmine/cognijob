# CogniJob — Anonymous & Fair Hiring Platform

**CogniJob** adalah platform pencarian kerja dan rekrutmen berbasis web (*full-stack monorepo*) yang mengedepankan **Anonymous Hiring** (pelamaran dan penyaringan awal tanpa bias identitas), **Company Transparency** (profil perusahaan lengkap beserta rating & ulasan anonim), serta **Application Tracking** dan **Messaging** terintegrasi.

Repository ini menggabungkan **Frontend (`fe-cognijob`)** dan **Backend API (`be-cognijob`)** dalam satu repository yang siap di-deploy bersamaan di **Vercel** dengan database **Neon PostgreSQL**.

---

## Daftar Isi

- [Fitur Utama](#fitur-utama)
- [Alur Bisnis Inti (Two-Phase Anonymous Hiring)](#alur-bisnis-inti-two-phase-anonymous-hiring)
- [Arsitektur & Tech Stack](#arsitektur--tech-stack)
- [Struktur Repository](#struktur-repository)
- [Prasyarat](#prasyarat)
- [Konfigurasi Environment Variables](#konfigurasi-environment-variables)
- [Instalasi & Menjalankan Secara Lokal](#instalasi--menjalankan-secara-lokal)
- [Daftar Skrip Monorepo](#daftar-skrip-monorepo)
- [Ringkasan Endpoint API](#ringkasan-endpoint-api)
- [Deployment di Vercel (Fullstack Single-Repo + Neon)](#deployment-di-vercel-fullstack-single-repo--neon)
- [Keamanan & Integritas Data](#keamanan--integritas-data)
- [Dokumen Referensi](#dokumen-referensi)
- [Tim Proyek](#tim-proyek)

---

## Fitur Utama

### 1. Akses Publik (Tanpa Login)
- **Landing Page** — Penjelasan cara kerja, keunggulan *anonymous hiring*, statistik publik real-time, dan FAQ.
- **Eksplorasi Lowongan Publik (`/jobs`, `/jobs/:id`)** — Pencarian dan filter lowongan aktif berdasarkan kata kunci, lokasi, level, tipe kerja, dan skill.
- **Direktori & Profil Perusahaan (`/companies`, `/companies/:id`)** — Informasi perusahaan, jumlah lowongan aktif, jumlah pengikut, serta **Workplace Rating & Review** anonim.
- **Autentikasi Lengkap** — Registrasi Job Seeker, Registrasi Recruiter (buat perusahaan baru atau gabung perusahaan dengan *Invite Code*), Login, dan Reset Password via email (`Forgot Password` → `Reset Password`).

### 2. Dashboard Job Seeker (`/jobseeker/*`)
- **Job Listing & Rekomendasi** — Pencarian lowongan, rekomendasi lowongan berbasis skill profil, serta manajemen **Bookmarked Jobs**.
- **Pelamaran Kerja Anonim** — Melamar menggunakan CV dari profil atau mengunggah CV baru (PDF maks. 5 MB) secara langsung.
- **Manajemen Profil & CV** — Kelola skill, pengalaman kerja, organisasi/volunteering, prestasi, portfolio, foto profil, CV PDF, indikator kelengkapan profil (*Profile Completeness*), serta pratinjau tampilan profil anonim (*Blind Preview*).
- **Tracking Status Lamaran & Persetujuan Buka Identitas** — Pantau progres lamaran secara jelas dan berikan persetujuan pembukaan identitas (*Reveal Identity*) saat lolos ke tahap lanjut.
- **Follow Perusahaan & Workplace Review** — Ikuti perusahaan favorit dan kirimkan rating/ulasan budaya kerja.
- **Messages & Notifications** — Percakapan langsung dengan recruiter (termasuk mode anonim sebelum identitas dibuka) dan pusat notifikasi dengan polling berkala.

### 3. Dashboard Recruiter (`/recruiter/*`)
- **Ringkasan Dashboard** — Statistik lowongan aktif, total pelamar, serta ringkasan status seluruh lamaran di level perusahaan (mendukung kolaborasi hingga **3 recruiter** per perusahaan).
- **Manajemen Lowongan (CRUD)** — Buat, publikasikan, ubah status (`draft` / `published` / `closed`), edit, dan kelola lowongan kerja.
- **Blind Screening & Manajemen Pelamar** — Evaluasi kandidat berdasarkan kompetensi (skill, pengalaman, prestasi, organisasi, portfolio, dan dokumen CV) tanpa bias identitas di tahap awal, lalu perbarui status sesuai aturan transisi (`submitted` → `reviewed` → `next_stage` → `accepted` / `rejected`).
- **Profil Perusahaan & Invite Code** — Edit profil perusahaan, unggah logo perusahaan, dan kelola **Company Invite Code** untuk mengundang anggota tim recruiter lain.
- **Messages, Notifications & Settings** — Komunikasi dengan kandidat per lamaran, notifikasi pelamar baru & persetujuan buka identitas, serta pengaturan akun & preferensi notifikasi.

---

## Alur Bisnis Inti (Two-Phase Anonymous Hiring)

1. **Fase 1 — Blind Screening (`submitted`, `reviewed`)**
   - Pelamaran bersifat anonim secara default (`isAnonymous = true`).
   - Recruiter hanya melihat alias deterministik (mis. `Kandidat #A1B2C3`) dan data kompetensi. Data sensitif (`name`, `email`, `photoUrl`, `location`, `whatsappNumber`, `gender`, `age`) disembunyikan di sisi server.
2. **Fase 2 — Consented Progressive Identity Reveal (`next_stage`, `accepted`)**
   - Recruiter dapat membuka 1 percakapan per lamaran (`1 application = 1 conversation`) dan tetap berkomunikasi menggunakan alias anonim.
   - Ketika kandidat lolos ke `next_stage` atau `accepted`, kandidat menerima notifikasi untuk menyetujui pembukaan identitas (`PATCH /api/applications/:id/reveal-identity`).
   - Setelah disetujui (`isIdentityRevealed = true`), recruiter dapat melihat nama lengkap, email, foto profil, lokasi, dan nomor WhatsApp aktif kandidat (sementara `gender` dan `age` tetap disembunyikan untuk meminimalkan bias).

### Pemetaan Status Lamaran

| Status Backend (`recruiterStatus`) | Label Recruiter | Status Pelamar (`applicantStatus`) | Label Job Seeker |
| :--- | :--- | :--- | :--- |
| `submitted` | Submitted | `applied` | Submitted (Lamaran Terkirim) |
| `reviewed` | Reviewed | `screening` | Reviewed (Sedang Direview) |
| `next_stage` | Next Stage | `interview` | Next Stage (Tahap Lanjut) |
| `accepted` | Accepted | `offer` | Accepted (Diterima) |
| `rejected` | Rejected | `rejected` | Rejected (Ditolak) |

---

## Arsitektur & Tech Stack

| Lapisan | Teknologi |
| :--- | :--- |
| **Frontend (`fe-cognijob`)** | React 19, Vite 8, Tailwind CSS v4, React Router v7, Axios, Lucide React |
| **Backend (`be-cognijob`)** | Node.js 20+, Express 5, TypeScript, Drizzle ORM, Zod, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, Multer, Pino, Nodemailer, Swagger (`swagger-ui-express`) |
| **Database** | **Neon PostgreSQL** (via `pg` Pool dengan TLS otomatis & dukungan serverless connection pooling) |
| **File Storage (Dual-Mode)** | **Vercel Blob** (`@vercel/blob`) jika `BLOB_READ_WRITE_TOKEN` dikonfigurasi, atau fallback otomatis ke tabel Neon `stored_files` yang disajikan via `GET /api/files/:fileId` |
| **Deployment** | **Vercel** (Static SPA dari `fe-cognijob/dist` + Serverless Function Express dari `api/index.js` yang membungkus bundle `esbuild` `be-cognijob/dist/index.cjs`) |
| **Testing & Quality** | Vitest, Supertest, TypeScript (`tsc --noEmit`), ESLint 9 |

---

## Struktur Repository

```text
cognijob/
├── api/
│   └── index.js                # Entrypoint Vercel Serverless Function (memuat bundle Express)
├── be-cognijob/                # Backend API (Express 5 + TypeScript + Drizzle ORM)
│   ├── src/
│   │   ├── config/             # Validasi & pembacaan environment variables (Zod)
│   │   ├── db/                 # Koneksi Neon PostgreSQL, Drizzle schema, & seeder
│   │   ├── lib/                # JWT, password, storage dual-mode, email, logger, swagger
│   │   ├── middlewares/        # Authenticate, authorize, validate, upload (Multer), error handler
│   │   ├── modules/            # Feature modules: auth, users, jobs, applications, bookmarks,
│   │   │                       # companies, ratings, notifications, messages, stats, files
│   │   ├── tests/              # Integration & unit tests (Vitest + Supertest)
│   │   ├── app.ts              # Konfigurasi Express & mounting router (/api dan /)
│   │   ├── index.ts            # Entrypoint server lokal
│   │   └── vercel-entry.ts     # Entrypoint build bundle Vercel
│   ├── schema.sql              # Skema SQL lengkap database PostgreSQL
│   ├── run_migration.ts        # Script migrasi idempotent untuk Neon PostgreSQL
│   └── drizzle.config.ts       # Konfigurasi Drizzle Kit
├── fe-cognijob/                # Frontend SPA (React 19 + Vite 8 + Tailwind CSS v4)
│   ├── src/
│   │   ├── components/         # Komponen UI reusable (Navbar, Sidebar, Footer, Modal, dll.)
│   │   ├── context/            # AuthContext & state global sesi
│   │   ├── layouts/            # Layout Publik, Job Seeker, & Recruiter
│   │   ├── pages/              # Halaman Landing, Auth, Public, JobSeeker, & Recruiter
│   │   ├── services/           # Axios client terpusat (`api.js`) & service per domain
│   │   └── utils/              # Helper storage token & utilitas UI
│   └── vite.config.js          # Konfigurasi Vite + proxy `/api` ke backend lokal
├── .env.example                # Template environment variables monorepo
├── package.json                # Skrip orkestrasi monorepo (install, dev, build, lint, test, db)
├── vercel.json                 # Konfigurasi build, serverless function, & routing Vercel
├── PRD.md                      # Product Requirements Document v2.0
├── DESIGN.md                   # Panduan Design System resmi CogniJob
├── AUDIT_AND_FIXES.md          # Laporan audit menyeluruh & daftar perbaikan
└── README.md                   # Dokumentasi utama proyek
```

---

## Prasyarat

- **Node.js** versi `20.x` atau lebih baru
- **npm** versi `10.x` atau lebih baru
- Akun & proyek database **Neon PostgreSQL** (gratis di [neon.tech](https://neon.tech))

---

## Konfigurasi Environment Variables

Salin file `.env.example` menjadi `.env` di root repository:

```bash
cp .env.example .env
```

| Variabel | Wajib | Deskripsi |
| :--- | :---: | :--- |
| `DATABASE_URL` | Ya | Connection string **Pooled** dari Neon PostgreSQL (untuk query runtime) |
| `DIRECT_URL` | Ya | Connection string **Direct / Unpooled** dari Neon PostgreSQL (untuk migrasi DDL) |
| `JWT_SECRET` | Ya | Kunci rahasia penandatanganan JWT (acak, minimal 32 karakter) |
| `JWT_EXPIRES_IN` | Tidak | Masa berlaku token JWT (default: `1d`) |
| `PORT` | Tidak | Port backend lokal (default: `3000`) |
| `APP_BASE_URL` | Tidak | Base URL API backend (otomatis mendeteksi domain produksi di Vercel; lokal: `http://localhost:3000`) |
| `FRONTEND_URL` | Tidak | URL frontend untuk tautan email reset password (otomatis di Vercel; lokal: `http://localhost:5173`) |
| `VITE_API_URL` | Tidak | Base URL API untuk frontend. **Kosongkan** untuk deploy monorepo satu domain agar otomatis memakai `/api` |
| `BLOB_READ_WRITE_TOKEN` | Tidak | Token **Vercel Blob** untuk penyimpanan file di CDN. Jika kosong, otomatis memakai fallback tabel Neon `stored_files` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Tidak | Konfigurasi SMTP untuk pengiriman email reset password |

> **Penting:** Jangan pernah meng-commit file `.env` yang berisi kredensial asli ke Git.

---

## Instalasi & Menjalankan Secara Lokal

1. **Clone repository & install seluruh dependensi (Backend + Frontend):**
   ```bash
   git clone <url-repository-kamu>
   cd cognijob
   npm run install:all
   ```

2. **Siapkan `.env` di root repository** dengan `DATABASE_URL`, `DIRECT_URL`, dan `JWT_SECRET` dari proyek Neon kamu.

3. **Jalankan migrasi database ke Neon PostgreSQL:**
   ```bash
   npm run db:migrate
   ```
   *(Opsional)* Isi data awal / seed untuk pengembangan:
   ```bash
   npm run db:seed
   ```

4. **Jalankan Backend dan Frontend pada dua terminal terpisah:**
   - Terminal 1 — Backend (`http://localhost:3000`):
     ```bash
     npm run dev:be
     ```
   - Terminal 2 — Frontend (`http://localhost:5173`, otomatis mem-proxy `/api` ke port `3000`):
     ```bash
     npm run dev:fe
     ```

5. **Akses lokal:**
   - Aplikasi Web: `http://localhost:5173`
   - Health Check API: `http://localhost:3000/api/health`
   - Dokumentasi Swagger API: `http://localhost:3000/api/docs`

---

## Daftar Skrip Monorepo

Semua perintah berikut dijalankan dari **root repository**:

| Perintah | Fungsi |
| :--- | :--- |
| `npm run install:all` | Meng-install seluruh dependensi (`dependencies` + `devDependencies`) di `be-cognijob` dan `fe-cognijob` |
| `npm run dev:be` | Menjalankan backend Express dalam mode watch (`tsx watch`) |
| `npm run dev:fe` | Menjalankan dev server Vite frontend |
| `npm run build` | Mem-build bundle backend Vercel (`be-cognijob/dist/index.cjs`) dan build produksi frontend (`fe-cognijob/dist`) |
| `npm run lint` | Menjalankan type-check TypeScript (`tsc --noEmit`) di backend dan `eslint .` di frontend |
| `npm test` | Menjalankan seluruh integration & unit test backend (`vitest run`) |
| `npm run db:migrate` | Menjalankan `schema.sql` dan migrasi inkremental ke Neon PostgreSQL |
| `npm run db:seed` | Menjalankan script seeder database |

---

## Ringkasan Endpoint API

Seluruh endpoint tersedia di bawah prefix `/api` (dan juga `/` untuk kompatibilitas). Dokumentasi interaktif lengkap tersedia di `/api/docs`.

- **Health & Docs:** `GET /api/health`, `GET /api/docs`
- **Auth:** `POST /api/auth/register/job-seeker`, `POST /api/auth/register/recruiter`, `POST /api/auth/login`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/me`
- **Users & Profile:** `GET /api/users/profile`, `GET /api/users/profile/preview`, `PUT /api/users/profile`, `POST /api/users/cv`, `DELETE /api/users/cv`, `POST /api/users/photo`, `POST /api/users/change-password`, `GET/PUT /api/users/preferences`, `DELETE /api/users/account`
- **Public Jobs & Stats:** `GET /api/public/jobs`, `GET /api/public/jobs/recommended`, `GET /api/public/jobs/:id`, `GET /api/public/stats`
- **Recruiter Jobs:** `GET /api/jobs/summary`, `GET /api/jobs`, `POST /api/jobs`, `GET /api/jobs/:id`, `PUT /api/jobs/:id`, `PATCH /api/jobs/:id/status`, `DELETE /api/jobs/:id`
- **Applications & Identity Reveal:** `POST /api/applications`, `GET /api/applications`, `GET /api/applications/summary`, `GET /api/applications/:id/status`, `PATCH /api/applications/:id/reveal-identity`, `GET /api/jobs/:jobId/applicants`, `GET /api/jobs/:jobId/applications/summary`, `GET /api/applications/:applicationId/detail`, `PATCH /api/applications/:id/status`
- **Bookmarks:** `GET /api/bookmarks`, `POST /api/bookmarks`, `DELETE /api/bookmarks/:jobId`
- **Companies & Follows:** `GET /api/companies`, `GET /api/companies/:companyId`, `GET /api/company/profile`, `PUT /api/company/profile`, `POST /api/company/logo`, `POST /api/companies/:companyId/follow`, `DELETE /api/companies/:companyId/follow`, `GET /api/follows/companies`
- **Workplace Ratings:** `POST /api/ratings`, `GET /api/companies/:companyId/ratings`
- **Notifications:** `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`
- **Messages & Conversations:** `GET /api/conversations`, `POST /api/conversations`, `GET /api/conversations/:id/messages`, `POST /api/conversations/:id/messages`, `PATCH /api/conversations/:id/read`
- **Stored Files (Neon Fallback):** `GET /api/files/:fileId`

---

## Deployment di Vercel (Fullstack Single-Repo + Neon)

Proyek ini sudah dikonfigurasi di [vercel.json](./vercel.json) agar Frontend dan Backend ter-deploy bersamaan dalam satu domain.

1. **Import Repository di Vercel Dashboard** dan atur **Build & Deployment Settings**:
   - **Root Directory:** kosongkan / arahkan ke root repository (`.`) — **jangan** pilih `fe-cognijob` atau `be-cognijob`.
   - **Framework Preset:** `Other`.
   - **Build / Output / Install Command Override:** biarkan **OFF** (otomatis dibaca dari `vercel.json`).
2. **Tambahkan Environment Variables di Vercel Project Settings:**
   - Wajib: `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`.
   - Opsional: `BLOB_READ_WRITE_TOKEN` (Vercel Blob), `SMTP_*` (email reset password).
   - Jangan isi `VITE_API_URL` agar frontend otomatis memanggil `/api` pada domain yang sama.
3. **Jalankan migrasi database Neon** (cukup sekali dari lokal):
   ```bash
   npm run db:migrate
   ```
4. **Deploy & Verifikasi:**
   - Buka `https://<domain-kamu>.vercel.app/api/health` → harus mengembalikan JSON:
     ```json
     { "success": true, "message": "Cognijob API is running" }
     ```
   - Buka halaman utama `https://<domain-kamu>.vercel.app` untuk menguji registrasi, lowongan, pelamaran, dan dashboard recruiter.

---

## Keamanan & Integritas Data

- **Blind Screening Server-Side:** Penyembunyian identitas kandidat dilakukan di backend (`applications.routes.ts`), bukan sekadar disembunyikan di UI.
- **Proteksi File CV Terpakai:** Penghapusan atau penggantian CV di profil tidak akan menghapus file CV yang masih direferensikan oleh lamaran yang sudah terkirim.
- **Company Invite Code:** Recruiter baru yang bergabung ke perusahaan yang sudah terdaftar wajib memasukkan kode undangan resmi perusahaan (maks. 3 recruiter per perusahaan).
- **Validasi & Proteksi HTTP:** Validasi skema input ketat dengan **Zod**, hashing password **bcrypt**, header keamanan **Helmet**, serta autentikasi **JWT** dengan pemeriksaan peran (`authorize`) dan validasi sesi browser.

---

## Dokumen Referensi

- [PRD.md](./PRD.md) — Product Requirements Document v2.0 (acuan produk & alur bisnis).
- [DESIGN.md](./DESIGN.md) — Panduan resmi sistem desain, palet warna, tipografi, dan komponen UI CogniJob.
- [AUDIT_AND_FIXES.md](./AUDIT_AND_FIXES.md) — Laporan audit menyeluruh & daftar perbaikan yang telah diimplementasikan.

---

## Tim Proyek

| Peran | Anggota |
| :--- | :--- |
| **Product Manager** | Indah Farida Kumala, Jean Sabrina Delifa |
| **UI/UX Designer** | Allifah Sava Fikrana, Nadia Ivanova |
| **Frontend Developer** | Sekar Rizky Anggraini, Syahla Amalia Ivanka, Luthfi Jatmiko Nugroho |
| **Backend Developer** | Naura Belva Qonita, Nadia Jasmine Aulia |
