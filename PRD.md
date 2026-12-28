# Product Requirements Document (PRD) — CogniJob v2.0

**Versi:** 2.0 (Updated & Synchronized Baseline)  
**Tanggal Pembaruan:** 28 Desember 2026  
**Acuan Sebelumnya:** `PRD Cognijob (1).pdf` (v1, 30 Maret 2026)  
**Dokumen Pendamping:**
- [AUDIT_AND_FIXES.md](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/AUDIT_AND_FIXES.md) — Daftar lengkap temuan audit teknis, sinkronisasi FE–BE, keamanan, dan solusi perbaikan.
- [DESIGN.md](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/DESIGN.md) — Panduan sistem desain resmi yang wajib dipertahankan saat perbaikan UI.

---

## 1. Ringkasan Eksekutif & Latar Belakang

**CogniJob** adalah platform pencarian kerja dan rekrutmen berbasis web yang mengedepankan **Anonymous Hiring** (pelamaran dan penyaringan awal tanpa identitas sensitif), **Company Transparency** (profil perusahaan lengkap beserta rating dan ulasan anonim), serta **Real-Time/Near Real-Time Application Tracking** dalam satu platform terintegrasi.

### 1.1. Masalah yang Diselesaikan
1. **Bias Awal Rekrutmen:** Nama, foto, gender, etnis, dan penampilan sering memicu bias tidak sadar pada tahap screening awal.
2. **Kurangnya Transparansi Perusahaan:** Pelamar kesulitan menilai budaya kerja dan reputasi perusahaan sebelum melamar.
3. **Ketidakpastian Status Lamaran (Ghosting):** Pelamar tidak mendapat kejelasan progres seleksi dan kanal komunikasi resmi dengan recruiter.
4. **Kesenjangan Implementasi v1:** Versi awal yang dibangun pada awal 2026 memiliki banyak ketidaksinkronan kontrak API antara `fe-cognijob` dan `be-cognijob`, data mock yang belum terhubung ke backend, serta kebuntuan alur bisnis (*deadlock* antara anonimitas kandidat dan komunikasi/reveal tahap lanjut).

### 1.2. Tujuan Produk v2.0
1. Menjamin **Blind Screening (Phase 1)** berjalan ketat tanpa kebocoran identitas sensitif.
2. Menyediakan mekanisme **Consented Progressive Identity Reveal (Phase 2)** ketika kandidat lolos ke tahap lanjutan (`next_stage` / `accepted`) agar rekrutmen bisa berlanjut secara nyata tanpa melanggar janji privasi.
3. Menyatukan seluruh kontrak status, endpoint API, validasi data, dan tampilan UI antara Frontend (`fe-cognijob`) dan Backend (`be-cognijob`).
4. Menghilangkan seluruh data mock/hardcoded dan memastikan seluruh fitur PRD berjalan *end-to-end* serta responsif di desktop maupun mobile.

---

## 2. User Persona

1. **Job Seeker (Pencari Kerja — mis. Rayanka, 23 tahun, Fresh Graduate IT)**
   - **Goals:** Melamar pekerjaan berbasis kompetensi tanpa bias identitas, membandingkan budaya perusahaan lewat ulasan objektif, memantau status lamaran secara jelas, dan berkomunikasi langsung saat lolos screening.
   - **Pain Points:** Khawatir ditolak karena faktor non-teknis, kurangnya transparansi perusahaan, tidak ada kejelasan status lamaran.
2. **Recruiter / HRD (Perekrut — mis. Sarah, 30 tahun, HR Recruiter)**
   - **Goals:** Mempublikasikan lowongan, menilai pelamar secara objektif berdasarkan skill dan pengalaman, memindahkan status kandidat secara terstruktur, menghubungi kandidat potensial, serta mengelola profil perusahaan.
   - **Pain Points:** Sulit mengelola banyak pelamar per lowongan, proses seleksi tidak terpusat, tidak ada mekanisme terstruktur untuk mengungkap identitas kandidat setelah lolos tahap awal.

---

## 3. Aturan Inti Bisnis & Arsitektur Alur (Core Business Rules)

### 3.1. Dua Fase Anonymous Hiring (Penyelesaian Deadlock v1)
1. **Fase 1 — Blind Screening (Status `submitted` & `reviewed`):**
   - Saat melamar (`POST /applications`), `isAnonymous` bernilai `true` secara default.
   - Recruiter **TIDAK BOLEH** menerima `userId`, `name`, `firstName`, `lastName`, `email`, `photoUrl`, `gender`, `age`, `location`, maupun `whatsappNumber`.
   - Sebagai pengganti identitas, backend mengembalikan alias anonim deterministik per lamaran (mis. `Kandidat #<6-char-id>`).
   - **Proteksi CV:** Di UI upload CV (profil & lamar kerja), sistem wajib menampilkan panduan agar pelamar mengunggah CV bebas identitas pribadi untuk pelamaran anonim. Di tampilan `ApplicantDetail`, recruiter mengevaluasi **Profil Kompetensi Anonim** (skill, pengalaman kerja, organisasi/volunteering, prestasi, portfolio). Akses file CV tetap disertai penanda atau opsi pembatasan sebelum tahap lanjut jika pelamar memilih *strict blind CV*.
2. **Fase 2 — Progressive Disclosure & Consented Reveal (Status `next_stage` & `accepted`):**
   - Begitu lamaran masuk tahap `reviewed` atau `next_stage`, **Recruiter atau sistem dapat membuka 1 conversation per lamaran** (`1 job application = 1 conversation`). Chat dapat berjalan **tetap secara anonim** menggunakan alias kandidat di sisi recruiter sampai kandidat menyetujui pembukaan identitas.
   - Saat status berpindah ke `next_stage` (atau `accepted`), sistem mengirim notifikasi kepada Job Seeker untuk memberikan **persetujuan pembukaan identitas** (`POST/PATCH /applications/:id/reveal-identity`).
   - Setelah Job Seeker menyetujui (`isIdentityRevealed = true`), barulah recruiter dapat melihat nama lengkap, email, foto profil, dan nomor WhatsApp aktif untuk kebutuhan wawancara/offering (`gender` dan `age` tetap disembunyikan demi meminimalkan bias).

### 3.2. Standarisasi Status Lamaran (Single Source of Truth)
Seluruh sistem menggunakan **1 enum kanonikal** di database dan API dengan label UI yang konsisten:

| Nilai Backend (`recruiterStatus`) | Label UI Recruiter | `applicantStatus` (API) | Label UI Job Seeker | Makna Bisnis |
| :--- | :--- | :--- | :--- | :--- |
| `submitted` | Submitted | `applied` | Submitted (Lamaran Terkirim) | Lamaran masuk, menunggu review recruiter. |
| `reviewed` | Reviewed | `screening` | Reviewed (Sedang Direview) | Recruiter sedang mengevaluasi profil anonim kandidat. |
| `next_stage` | Next Stage | `interview` | Next Stage (Tahap Lanjut / Interview) | Kandidat lolos screening; chat & permintaan reveal identitas aktif. |
| `accepted` | Accepted | `offer` | Accepted (Diterima / Offer) | Kandidat diterima; proses offering. |
| `rejected` | Rejected | `rejected` | Rejected (Ditolak) | Lamaran tidak dilanjutkan. |

**Aturan Transisi Status (Recruiter):**
- `submitted` → `reviewed` | `next_stage` | `rejected` *(disarankan mendukung transisi bertahap `submitted → reviewed → next_stage → accepted` dan tetap mengizinkan `rejected` dari status non-terminal mana pun)*.
- `reviewed` → `next_stage` | `rejected`.
- `next_stage` → `accepted` | `rejected`.
- `accepted` dan `rejected` bersifat terminal.

### 3.3. Onboarding Recruiter & Keamanan Perusahaan
- Satu perusahaan dapat memiliki maksimal **3 recruiter** (`company_recruiters`).
- Pada registrasi Recruiter:
  - Input wajib: `firstName`, `lastName`, `email`, `password`, dan pemilihan mode perusahaan (`companyMode`: `"new"` atau `"existing"`).
  - Mode `"new"`: membuat perusahaan baru (`companyName`, `industry`, `location`, `workplaceTag`).
  - Mode `"existing"`: memilih perusahaan terdaftar dari daftar (`GET /companies`) dan wajib memvalidasi **kode undangan perusahaan (Company Invite Code)** atau persetujuan admin perusahaan agar pihak luar tidak bisa membajak akses lowongan/pelamar perusahaan lain.
- Seluruh data lowongan, ringkasan dashboard (`GET /jobs/summary`), dan percakapan recruiter di-scope berdasarkan **`companyId`** (bukan hanya `createdBy`), sehingga maksimal 3 recruiter dalam perusahaan yang sama dapat berkolaborasi tanpa data terputus.

### 3.4. Akses Publik vs Terautentikasi
- **Publik (Tanpa Login):** Landing Page, Browse Lowongan Publik (`/jobs` & `/jobs/:id` atau akses dari Landing), Browse Profil Perusahaan (`/companies` & `/companies/:id`), serta membaca Workplace Rating & Review anonim.
- **Memerlukan Login:** Melamar pekerjaan (`job_seeker`), Bookmark lowongan (`job_seeker`), Follow perusahaan (`job_seeker`), Mengirim Rating/Review (`job_seeker`), Dashboard & CRUD Profil, Messages, Notifications, dan seluruh fitur Recruiter.
- **Redirect Cerdas:** Jika pengguna belum login menekan "Lamar" atau "Bookmark", arahkan ke `/login?redirect=<targetPath>` dan kembalikan ke halaman tujuan setelah login berhasil.

---

## 4. Arsitektur Sistem

1. **Frontend Web (`fe-cognijob`):** React 19 + Vite + Tailwind CSS v4 + React Router v7 + Axios.
   - Base URL API wajib menggunakan environment variable `VITE_API_URL` (dengan fallback lokal/staging yang jelas), bukan URL hardcoded.
   - Satu instance Axios terpusat (`src/services/api.js`) untuk seluruh service (dilarang mencampur `fetch` manual atau key storage berbeda).
2. **Backend API (`be-cognijob`):** Node.js + Express 5 + TypeScript + Drizzle ORM + Zod validation + JWT Auth.
   - Satu struktur router tunggal (`src/modules/*`) yang di-mount di `src/app.ts` (folder duplikat `src/routes/*` dan `src/schemas/*` harus dibersihkan).
3. **Database:** PostgreSQL (**Neon**) yang dikelola konsisten via Drizzle schema (`src/db/schema.ts`), `schema.sql`, dan script migrasi (`be-cognijob/run_migration.ts`).
4. **Object Storage:** Dual-mode storage (`src/lib/storage.ts`): menggunakan **Vercel Blob** jika `BLOB_READ_WRITE_TOKEN` dikonfigurasi, atau otomatis fallback ke tabel Neon `stored_files` (disajikan via `GET /api/files/:fileId`) untuk CV (PDF maks 5 MB), Foto Profil (JPG/PNG/WEBP maks 2 MB), dan Logo Perusahaan (JPG/PNG/WEBP maks 2 MB).
5. **Email Service & Reset Password:** SMTP (Nodemailer) dengan link reset mengarah ke `${FRONTEND_URL}/reset-password?token=...`.
6. **Real-Time / Near Real-Time Sync:** Karena backend berjalan di lingkungan serverless (Vercel), pembaruan pesan dan notifikasi menggunakan **polling terkontrol (interval 5–15 detik saat halaman aktif)**, bukan `ws` server atau broadcast global tanpa otorisasi.

---

## 5. Sitemap & Scope Halaman Terbaru

### 5.1. Public & Auth
- `/` — Landing Page (Navbar sticky + mobile menu, Hero, Cara Kerja, Keunggulan, FAQ Accordion, Footer)
- `/jobs` & `/jobs/:id` — Eksplorasi lowongan publik (CTA "Explore Jobs" dari Landing Page)
- `/companies` & `/companies/:id` — Daftar & detail perusahaan publik beserta rating
- `/login` — Login & Forgot Password (terintegrasi ke `POST /auth/login` dan `POST /auth/forgot-password`)
- `/reset-password` — Reset kata sandi dari tautan email (`POST /auth/reset-password`)
- `/register` — Pemilihan Role (`Job Seeker` / `Recruiter`)
- `/register/job-seeker` & `/register/recruiter` — Registrasi tervalidasi sesuai role

### 5.2. Job Seeker Dashboard (`/jobseeker/*`)
- `/jobseeker/joblisting` — Search, filter (`location`, `level`, `employmentType`, `skills`), Job Recommendation (`/public/jobs/recommended`), Explore Active Jobs, dan tab/section **Bookmarked Jobs**
- `/jobseeker/joblisting/:id` — Detail lowongan, tombol Bookmark toggle, tombol Lamar, link ke detail perusahaan spesifik
- `/jobseeker/joblisting/:id/lamar` — Form lamar anonim: pilih CV profil (tampilkan file aktual) atau upload CV baru langsung ke `/users/cv`, ringkasan kelengkapan profil, simpan lamaran
- `/jobseeker/companies` & `/jobseeker/companies/:companyId` — Daftar perusahaan (jumlah lowongan aktif real), filter industri/lokasi/ukuran, detail perusahaan + lowongan aktif + tombol **Follow/Unfollow** + **Workplace Rating & Review** (lihat ulasan & kirim ulasan bagi yang pernah melamar)
- `/jobseeker/applicant-status` — Ringkasan 5 status, filter tab, timeline progres, detail status, tombol persetujuan **Reveal Identity** saat `next_stage`/`accepted`, tombol buka chat jika percakapan sudah tersedia
- `/jobseeker/messages` — Daftar percakapan per lamaran (`1 job = 1 conversation`), status unread, kirim/baca pesan
- `/jobseeker/notifications` — Daftar notifikasi asli dari API (`application_status`, `new_message`, `job_recommendation`, `deadline_reminder`), mark as read, mark all read, hapus notifikasi
- `/jobseeker/profile` — Profile Empty/Filled, **indikator Profile Completeness (%)**, **Anonymous Profile Preview** (simulasi tampilan di mata recruiter)
- `/jobseeker/editprofile` — Edit seluruh field profil termasuk `portfolioLink`, `firstName`/`lastName`, `location`, `skills`, `interests`, `workExperience`, `awards`, `organizationExperience`, foto, dan CV
- `/jobseeker/settings` — Ubah kata sandi, kelola akun, hapus akun, dan tombol Logout di sidebar/header

### 5.3. Recruiter Dashboard (`/recruiter/*`)
- `/recruiter/dashboard` — Overview summary cards real-time dari `GET /jobs/summary` (Lowongan Aktif, Pelamar Baru, Perlu Direview, Total Diterima), Pipeline Status, Job Terbaru dengan jumlah pelamar
- `/recruiter/jobs` — Tabel semua lowongan (`Semua`, `Aktif`, `Draft`, `Tutup`) dengan **jumlah pelamar aktual (`applicantCount`)**, aksi View, Edit, Delete (dengan confirmation dialog)
- `/recruiter/create-job` — Form buat lowongan lengkap (`title`, `description`, `requirements`, `category`, `location`, `employmentType`, `level`, `skills`, `salaryRange`, `benefits`, `expiresAt`, status `published`/`draft`)
- `/recruiter/edit-job/:id` — Edit seluruh field lowongan + ubah status (`draft` / `published` / `closed`)
- `/recruiter/jobs/job/:id` — Detail lowongan lengkap milik perusahaan
- `/recruiter/applicants` — Daftar lowongan dengan jumlah pelamar & pending review untuk masuk ke daftar pelamar per job
- `/recruiter/applicants/list/:jobId` — Daftar pelamar **berkonteks job**, pipeline summary card, filter status, **search keyword skill**, dan sorting tanggal melamar
- `/recruiter/applicant/detail/:id` — **Applicant Review Page (Core Feature)**: tampilan profil kompetensi anonim (`skills`, `workExperience`, `awards`, `organizationExperience`, `interests`, `portfolioLink`, `profileCompleteness`, CV), tombol keputusan (`reviewed`, `next_stage`, `accepted`, `rejected`), dan tombol **Mulai/Buka Percakapan** (aktif meski kandidat masih anonim, langsung membuka `POST /conversations/applications/:applicationId` dan mengarahkan ke `/recruiter/messages`)
- `/recruiter/messages` — Daftar percakapan (menampilkan alias anonim atau nama asli jika sudah reveal + nama lowongan), unread count, chat thread terhubung ke API
- `/recruiter/company-profile` — View & Edit profil perusahaan terhubung ke `GET/PUT /company/profile`, upload logo `POST /company/logo`, daftar anggota recruiter (`GET /company/members`), serta rating & ulasan perusahaan (`GET /companies/:id/ratings`)
- `/recruiter/settings` — Terhubung ke API nyata: Account Identity (`GET/PUT /users/profile`), Security (`POST /users/change-password`), dan Notification Preferences (`GET/PUT /users/preferences`)

---

## 6. Kebutuhan Non-Fungsional & Acceptance Criteria

1. **Keamanan & Privasi:**
   - Zero hardcoded credentials atau secret key di repository (`.env.example` hanya berisi placeholder).
   - Validasi kepemilikan (*authorization / IDOR guard*) di setiap endpoint recruiter dan job seeker.
   - Proteksi anonimitas diverifikasi lewat automated integration test (memastikan tidak ada kebocoran `name`, `email`, `photoUrl`, `gender`, `age` di list pelamar, detail pelamar, maupun pesan sebelum reveal).
2. **Responsivitas Mobile:**
   - Seluruh halaman publik, auth, Job Seeker dashboard, dan Recruiter dashboard wajib dapat digunakan di viewport mobile (`360px–430px`) dengan drawer sidebar dan grid responsif tanpa *horizontal overflow*.
3. **Konsistensi Data & Error Handling:**
   - Loading state, empty state, dan error banner yang informatif (tanpa `alert()` browser mentah atau `console.log` token sensitif).
   - `401 Unauthorized` dari API otomatis membersihkan sesi dan mengarahkan ke `/login`.
4. **Quality Gate Sebelum Rilis:**
   - `npm run lint`, `npm run build`, dan `npm test` di `be-cognijob` maupun `fe-cognijob` berjalan bersih tanpa error.
