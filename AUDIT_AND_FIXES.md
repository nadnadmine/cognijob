# Audit Menyeluruh & Daftar Perbaikan Website CogniJob

**Tanggal Audit:** 28 Desember 2026  
**Status Eksekusi:** ✅ Seluruh perbaikan kode P0, P1, P2, dan P3 telah diimplementasikan pada `be-cognijob` dan `fe-cognijob` serta diverifikasi (`eslint`, `vite build`, `tsc --noEmit`, `build:vercel`, dan `vitest`).  
**Tindakan Manual Wajib (Ops/Deploy — Monorepo Vercel + Neon PostgreSQL):**
1. **Kredensial & Database Neon (P0-1):** Buat proyek baru di **Neon** dan set `DATABASE_URL` (pooled connection string), `DIRECT_URL` (direct/unpooled connection string), serta `JWT_SECRET` baru yang kuat (≥ 32 karakter) pada `.env` lokal dan Vercel Environment Variables.
2. **Migrasi Database Neon:** Jalankan `npm run db:migrate` dari root repository untuk mengeksekusi seluruh `schema.sql` (termasuk tabel `stored_files`) dan migrasi kolom tambahan (`companies.invite_code`, `job_applications.is_identity_revealed`, `job_applications.identity_revealed_at`).
3. **Storage & Environment Variables:** Secara default upload file (CV, foto profil, logo perusahaan) otomatis tersimpan di Neon (`stored_files` via `/api/files/:fileId`). Opsional: tambahkan `BLOB_READ_WRITE_TOKEN` (Vercel Blob) di Vercel untuk CDN object storage eksternal. Untuk deploy monorepo satu domain, `VITE_API_URL` tidak perlu diisi (otomatis memakai `/api`).

**Cakupan:** Backend ([be-cognijob](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/be-cognijob)), Frontend ([fe-cognijob](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob)), Arsitektur Database, Keamanan, dan Business/User Flow terhadap `PRD Cognijob (1).pdf`.

---

## Ringkasan Eksekutif

Secara fondasi, backend (`be-cognijob`) sudah memiliki banyak modul yang cukup lengkap, namun **terfragmentasi** akibat adanya sisa struktur lama (`src/routes/*`, `src/schemas/*`, `message.routes.ts`), perbedaan kontrak endpoint, dan beberapa bug SQL/keamanan fatal. Sementara itu, frontend (`fe-cognijob`) masih mengandung **banyak halaman mock/hardcoded**, **inkonsistensi penyimpanan token (`localStorage` vs `sessionStorage`)**, **endpoint URL yang tidak cocok dengan backend**, serta **kebuntuan alur bisnis inti** (*Anonymous Hiring* dan *Messaging*).

### Indeks Tingkat Keparahan
- **P0 — Kritis (Keamanan, Crash, Kebocoran Data, Alur Inti Mati Total)**
- **P1 — Tinggi (Fitur Tidak Sinkron FE–BE, Mock Data, Bug Fungsional)**
- **P2 — Sedang (Fitur PRD Belum Ada di UI/BE, Gap Business Flow, Mobile UX)**
- **P3 — Rendah (Dead Code, Inkonsistensi Kode, Cleanup & DevEx)**

---

## Bagian 1: Temuan P0 — Kritis (Wajib Ditangani Pertama)

| ID | Area | Temuan & Lokasi | Dampak | Solusi Perbaikan |
| :--- | :--- | :--- | :--- | :--- |
| **P0-1** | **Security (BE)** | Kredensial produksi aktif (`DATABASE_URL` + password, `JWT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`) ter-commit di [be-cognijob/.env.example](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/be-cognijob/.env.example#L1-L9). | Siapa pun yang membaca repo memiliki akses penuh ke database Postgres dan bypass RLS Supabase. | **Segera rotasi** password DB Supabase, `JWT_SECRET`, dan `SUPABASE_SERVICE_ROLE_KEY`. Ganti isi `.env.example` dengan nilai placeholder saja dan bersihkan riwayat git jika perlu. |
| **P0-2** | **SQL Bug (BE)** | `GET /conversations/:id` menggunakan `eq(schema.messages.deletedAt, null as any)` di [conversations.routes.ts](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/be-cognijob/src/modules/messages/conversations.routes.ts#L316-L331). | Di SQL, `deleted_at = NULL` selalu bernilai `UNKNOWN`/false. **Riwayat pesan chat selalu kosong (`[]`)** meskipun pesan tersimpan di DB! | Ganti menjadi `isNull(schema.messages.deletedAt)` (import `isNull` dari `drizzle-orm`). |
| **P0-3** | **Privacy Leak (BE)** | `GET /conversations/:id` melakukan `.leftJoin(schema.users, ...)` dan me-return `senderName: schema.users.name` di [conversations.routes.ts](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/be-cognijob/src/modules/messages/conversations.routes.ts#L305-L315). | **Membocorkan nama asli Job Seeker** ke Recruiter pada pesan yang dikirim kandidat meskipun `isAnonymous === true`. | Masking `senderName` menjadi `"Anonymous Candidate"` (atau alias kandidat) jika `isAnonymous === true` dan identitas belum di-reveal. |
| **P0-4** | **Auth & Token Sync (FE)** | Token disimpan di `localStorage` dengan key `auth_token` & `user_data` ([storage.js](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/utils/storage.js#L1-L27)), tetapi:<br>1. [authServices.js](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/services/authServices.js#L10-L38) mengecek `data.token` padahal backend mengirim `data.data.token`.<br>2. [Login.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/pages/Login.jsx#L104-L105) menyimpan user ke key `'user'` (bukan `'user_data'`).<br>3. [companyServices.js](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/services/companyServices.js#L5-L35) dan [chatServices.js](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/services/chatServices.js#L3-L44) memakai `fetch` + `sessionStorage.getItem("token")`. | Semua request `companyServices` (profil perusahaan recruiter) dan `chatServices` (Messages recruiter & start chat) mengirim `Bearer null` → **selalu gagal 401 Unauthorized**. | Hapus penggunaan `fetch` + `sessionStorage` di `companyServices.js` & `chatServices.js`; gunakan instance `api` ([api.js](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/services/api.js)) sepenuhnya. Perbaiki `authServices.js` membaca `response.data?.data?.token` dan simpan melalui `saveToken` & `saveUser`. |
| **P0-5** | **Messages Crash & Route Mismatch (FE–BE)** | Ketidaksinkronan total di modul Messages Recruiter:<br>1. [ApplicantDetail.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/pages/recruiter/ApplicantDetail.jsx#L45-L58) memblokir chat saat `applicant.isAnonymous` dan memanggil `createConversation({ participantId })`, sedangkan `chatServices` mengirim `POST /conversations` dengan `{ applicationId }`, sementara BE `app.ts` hanya menerima `POST /conversations/applications/:applicationId`.<br>2. `ApplicantDetail.jsx` navigate ke `/recruiter/messages/${convId}` yang tidak ada di [App.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/App.jsx#L74).<br>3. [Messages.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/pages/recruiter/Messages.jsx#L17-L100) membaca `res.data` (padahal BE mengirim `res.data.conversations`), memanggil `chat.name.charAt(0)` (padahal BE mengirim `seekerName` yang bernilai `null` jika anonim → **crash TypeError**), serta memanggil `GET /conversations/:id/messages` yang tidak ada di `conversations.routes.ts`. | Fitur chat Recruiter **crash dan tidak berfungsi sama sekali** dari awal hingga akhir. | Satukan `chatServices.js` dan `conversationServices.js`. Izinkan recruiter membuka conversation per `applicationId` meski kandidat masih anonim (`POST /conversations/applications/:applicationId`). Gunakan alias `"Kandidat Anonim"` saat `seekerName === null`. Arahkan ke `/recruiter/messages` (dengan state `conversationId`). |
| **P0-6** | **Hardcoded Dummy CV (FE)** | [LamarJob.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/pages/JobSeeker/LamarJob.jsx#L82-L90) selalu mengirim `cvUrl: "https://storage.supabase.co/object/public/cv-files/dummy-cv.pdf"`, tidak mengunggah `uploadedFile` ke `POST /users/cv` dan tidak mengambil `cvUrl` dari profil. | Semua lamaran kerja masuk ke database dengan link dummy yang mati; CV asli pelamar tidak pernah terkirim. | Ambil `cvUrl` asli dari `GET /users/profile` untuk opsi "Gunakan CV dari profil", dan jika opsi "Upload CV baru" dipilih, unggah file dulu ke `POST /users/cv` lalu kirim `cvUrl` hasil upload ke `POST /applications`. |
| **P0-7** | **Route Mount Bug: Ratings (BE)** | Di [app.ts](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/be-cognijob/src/app.ts#L102), `app.use("/ratings", ratingRouter)`, sementara di [ratings.routes.ts](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/be-cognijob/src/modules/ratings/ratings.routes.ts#L142) path-nya `/companies/:id/ratings`. | Endpoint menjadi `GET /ratings/companies/:id/ratings` (tidak sesuai REST convention maupun `API_ENDPOINTS.md`). | Mount `ratingRouter` dengan benar (misal `GET /companies/:id/ratings` dan `POST /ratings`), lalu perbarui dokumentasi Swagger dan `API_ENDPOINTS.md`. |
| **P0-8** | **Security: Existing Company Hijack (BE)** | Di [auth.routes.ts](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/be-cognijob/src/modules/auth/auth.routes.ts#L237-L265), siapa pun dapat mendaftar sebagai recruiter dengan `companyMode: "existing"` hanya dengan mengirim `existingCompanyId` (yang publik di `GET /companies`) tanpa verifikasi apa pun. | Pengguna jahat bisa bergabung ke perusahaan target (selama `< 3` recruiter) dan langsung melihat semua lowongan, pelamar, serta mengubah profil perusahaan tersebut. | Tambahkan mekanisme **Company Invite Code / Token** atau domain email verification untuk bergabung dengan perusahaan existing. |

---

## Bagian 2: Temuan P1 — Tinggi (Tidak Sinkron, Mock Data, Bug Fungsional)

### 2.1. Backend (`be-cognijob`)
1. **Endpoint `GET /jobs/summary` salah scope & rentan `undefined`** ([jobs-summary.routes.ts](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/be-cognijob/src/modules/jobs/jobs-summary.routes.ts#L19-L36))
   - **Masalah:** Memfilter berdasarkan `created_by = recruiterId` (seharusnya `company_id = membership.companyId` agar konsisten dengan multi-recruiter), dan melakukan `.from(jobListings).where(createdBy)` sehingga jika recruiter belum membuat job, `summary` bernilai `undefined`.
   - **Perbaikan:** Ambil `membership = await ensureRecruiterCompanyMembership(...)`, hitung agregasi berdasarkan `companyId`, dan kembalikan nilai `0` jika belum ada job.
2. **Query `GET /public/jobs/:id` tidak mengecek `expiresAt` dan memanggil Supabase channel** ([public-jobs.routes.ts](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/be-cognijob/src/modules/jobs/public-jobs.routes.ts#L186-L216))
   - **Masalah:** Job yang sudah kedaluwarsa masih bisa dibuka detailnya; setiap GET memanggil `await supabase.channel("public-jobs").send(...)` yang menambah latensi di serverless.
   - **Perbaikan:** Tambahkan filter `expiresAt IS NULL OR expiresAt > NOW()`. Hapus `await` realtime broadcast yang tidak dikonsumsi client.
3. **`GET /companies` & `GET /companies/:companyId/public` tidak mengembalikan `logoUrl` dan `activeJobsCount`** ([companies.routes.ts](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/be-cognijob/src/modules/companies/companies.routes.ts#L28-L115))
   - **Masalah:** `companyPublicSelect` tidak memasukkan `schema.companies.logoUrl`, dan list perusahaan hanya menghitung `followerCount` tanpa jumlah lowongan aktif (`jobsCount`).
   - **Perbaikan:** Tambahkan `logoUrl` ke `companyPublicSelect` & `publicJobSelect`, serta tambahkan subquery `activeJobsCount` (`status = 'published'` dan belum expired) di `GET /companies`.
4. **Filter `type` di `GET /notifications` kurang `"new_applicant"`** ([notifications.routes.ts](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/be-cognijob/src/modules/notifications/notifications.routes.ts#L18-L21))
   - **Masalah:** Schema enum punya `"new_applicant"`, tetapi Zod query schema tidak mengizinkannya.
   - **Perbaikan:** Tambahkan `"new_applicant"` ke enum filter Zod.
5. **Link Reset Password mengarah ke URL Backend** ([email.service.ts](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/be-cognijob/src/lib/email.service.ts#L4))
   - **Masalah:** Link dibuat ke `${APP_BASE_URL}/auth/reset-password?token=...` (backend POST route), bukan halaman frontend.
   - **Perbaikan:** Gunakan `env.FRONTEND_URL` sehingga link mengarah ke `${FRONTEND_URL}/reset-password?token=${token}`.
6. **Ketidaksinkronan `jobs.schemas.ts` vs `schema.ts` untuk `skills`** ([jobs.schemas.ts](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/be-cognijob/src/modules/jobs/jobs.schemas.ts#L19) vs [schema.ts](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/be-cognijob/src/db/schema.ts#L337))
   - **Masalah:** Zod memvalidasi `skills: z.array(z.string())`, sementara kolom DB adalah `text("skills")`. Juga `public-jobs.routes.ts` memakai `ilike(skills, '%...%')`.
   - **Perbaikan:** Terima string atau array di Zod lalu normalisasi sebagai comma-separated string sebelum simpan (atau ubah ke `jsonb`/array konsisten).
7. **`schema.sql` tidak sinkron dengan `src/db/schema.ts`** ([schema.sql](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/be-cognijob/schema.sql))
   - **Masalah:** `schema.sql` belum memiliki `first_name`, `last_name`, `location`, `whatsapp_number`, `company_follows`, `recruiter_preferences`, `logo_url`, `website`, `contact_email`, `founded_at`, `employee_count`, `benefits`, `skills`, `level`, `'new_applicant'`, dan perbedaan tipe `TEXT` vs `JSONB`.
   - **Perbaikan:** Gunakan migrasi Drizzle resmi (`drizzle/`) sebagai satu-satunya acuan DDL dan perbarui/hapus `schema.sql` agar tidak menyesatkan.
8. **Error Handling Validation Wrapper** ([validate.ts](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/be-cognijob/src/middlewares/validate.ts#L28))
   - **Masalah:** `validate.ts` melempar `new HttpError(400, "Validation failed", error)` dengan raw `ZodError` (tidak di-flatten) dan pesan error generik sehingga FE sulit menampilkan field yang salah.
   - **Perbaikan:** Flatten `error.flatten()` di `validate.ts` atau teruskan `error` langsung ke `errorHandler`.

### 2.2. Frontend (`fe-cognijob`)
1. **Endpoint `fetchRecommendedJobs` salah URL** ([jobServices.js](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/services/jobServices.js#L21))
   - **Masalah:** Memanggil `GET /recommended/jobs`, padahal backend berada di `GET /public/jobs/recommended`.
   - **Perbaikan:** Ubah menjadi `api.get('/public/jobs/recommended')`.
2. **Halaman Masih 100% Mock / Tidak Terhubung ke API:**
   - [Notif.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/pages/JobSeeker/Notif.jsx#L1-L90): Seluruh notifikasi hardcoded! Tidak memanggil `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`, atau `DELETE /notifications/:id`.
   - [CompanyProfile.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/pages/recruiter/CompanyProfile.jsx#L1-L425): Seluruh data `"TechCogni Indonesia"` hardcoded! Tidak memanggil `GET /company/profile`, `PUT /company/profile`, `POST /company/logo`, `GET /company/members`, maupun `GET /companies/:id/ratings`. Field `tagline` dan `values` tidak ada di skema backend (seharusnya `workplaceTag`, `website`, `contactEmail`, `foundedAt`, `employeeCount`).
   - [Settings.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/pages/recruiter/Settings.jsx#L1-L366): Data `"Marcus Chen"` & password hardcoded! Tidak memanggil `GET/PUT /users/profile`, `POST /users/change-password`, maupun `GET/PUT /users/preferences`.
   - [DashboardOverview.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/pages/recruiter/DashboardOverview.jsx#L50-L68): 7 dari 8 `StatCard` (Pelamar baru, Perlu direview, Diterima, Lamaran Masuk, Telah direview, Diterima, Ditolak) hardcoded `"0"`! Tidak memanggil `GET /jobs/summary`.
   - [Jobs.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/pages/recruiter/Jobs.jsx#L99): Kolom pelamar hardcoded `0 Pelamar` padahal backend `GET /jobs` sudah mengirim `job.applicantCount`.
3. **Register Flow Hardcoded & Kehilangan Input** ([Register.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/pages/Register.jsx#L86-L120))
   - **Masalah:** Job Seeker selalu mengirim `gender: "female", age: 20` secara diam-diam! Recruiter selalu mengirim `firstName: "Admin", lastName: "Recruiter"`, `companyMode: "new"`, dan field perusahaan hardcoded (`industry: "Technology"`, `location: "Jakarta"`), tanpa opsi nama recruiter maupun `companyMode: "existing"`. Tombol `Daftar` tidak memiliki `disabled={loading}`.
   - **Perbaikan:** Hapus nilai default palsu `gender`/`age`, tambahkan input Nama Depan/Belakang untuk Recruiter serta pilihan mode perusahaan (`Buat Baru` / `Gabung Perusahaan`).
4. **Forgot Password & Reset Password Mati** ([Login.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/pages/Login.jsx#L121-L123))
   - **Masalah:** `handleResetPassword` hanya `console.log('Reset link sent to:', form.email)`. Belum ada rute `/reset-password` di `App.jsx`.
   - **Perbaikan:** Hubungkan ke `POST /auth/forgot-password` dan buat halaman `/reset-password` yang memanggil `POST /auth/reset-password`.
5. **Companies Detail & Fitur Mati** ([Companies.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/pages/JobSeeker/Companies.jsx#L46-L280))
   - **Masalah:** `availableJobs` hardcoded `[]` (tidak memanggil `GET /companies/:companyId/public`), jumlah lowongan membaca `comp.jobsCount` yang tidak dikirim backend (`0 Lowongan`), tombol `Ikuti` dan `Lamar` tidak memiliki `onClick`, serta **fitur Rating & Review perusahaan hilang total**! Menggunakan gambar Unsplash eksternal hardcoded untuk banner & map.
   - **Perbaikan:** Panggil `GET /companies/:companyId/public` dan `GET /companies/:id/ratings` saat detail dibuka, aktifkan tombol Follow (`POST/DELETE /companies/:id/follow`), arahkan tombol `Lamar` ke detail job, dan tambahkan UI daftar review + form submit rating (`POST /ratings`).
6. **Bug Navigasi & Data Profil Job Seeker:**
   - [DetailJobListing.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/pages/JobSeeker/DetailJobListing.jsx#L56-L152): Tombol error fallback mengarah ke `/jobseeker/dashboard` (rute tidak ada → halaman kosong! Seharusnya `/jobseeker/joblisting`). Tombol `Lihat Perusahaan` hanya ke `/jobseeker/companies` tanpa membuka detail perusahaan terkait.
   - [EditProfileForm.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/pages/JobSeeker/EditProfileForm.jsx#L218-L250) vs [ProfileFilled.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/pages/JobSeeker/ProfileFilled.jsx#L191): Ketidaksesuaian nama field volunteering (`vol.name` saat edit vs `vol.organization` saat tampil) menyebabkan nama organisasi selalu kosong!
   - [EditProfileLogic.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/pages/JobSeeker/EditProfileLogic.jsx#L86-L108): Input `currentPosition`, `lastEducation`, `email`, `totalExperience` di form tidak pernah dikirim/disimpan, dan input `portfolioLink` tidak ada di form. Hapus CV di UI juga tidak persisten karena backend belum punya `DELETE /users/cv`.
   - [LamarJob.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/pages/JobSeeker/LamarJob.jsx#L19-L80): Saat memilih "Upload CV baru", input form tambahan (`pengalamanTotal`, `lokasi`, `pendidikan`, `skills`, `pengalamanList`) tidak dikirim atau disimpan ke mana pun.
7. **Recruiter Create/Edit Job Kehilangan Field Penting** ([CreateJob.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/pages/recruiter/CreateJob.jsx), [EditJob.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/pages/recruiter/EditJob.jsx))
   - **Masalah:** `category` hardcoded `"Engineering"` di `CreateJob`, dan field `category`, `level`, `skills`, `benefits`, `expiresAt` tidak ada di form Create maupun Edit padahal backend dan filter Job Seeker membutuhkannya.
8. **Hardcoded API Base URL & Tidak Ada 401 Interceptor** ([api.js](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/services/api.js#L4-L35))
   - **Masalah:** `baseURL` hardcoded `'https://be-cognijob.vercel.app/'` (di `api.js`, `authServices.js`, `companyServices.js`, `chatServices.js`). Tidak ada response interceptor untuk menangani token expired (`401`).
   - **Perbaikan:** Gunakan `import.meta.env.VITE_API_URL`, satukan semua pemanggilan ke satu instance Axios, dan tambahkan response interceptor `401` untuk clear token + redirect ke `/login`.
9. **Bubble Alignment Bug di Messages Recruiter** ([Messages.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/pages/recruiter/Messages.jsx#L96-L102))
   - **Masalah:** Mengecek `msg.senderId !== selectedChat.recruiterId`, padahal `GET /conversations` tidak mengembalikan `recruiterId` → semua pesan tampil di sisi kanan sebagai pesan sendiri! Juga salah membalik logika (`!== recruiterId` malah menganggap pesan pelamar sebagai sisi kanan).

---

## Bagian 3: Temuan P2 — Sedang (Business Flow, Fitur PRD Hilang, Mobile UX)

1. **Deadlock Alur Anonymous Hiring (Identitas Tidak Bisa Dibuka di Tahap Lanjut):**
   - **Masalah:** PRD & FAQ berjanji identitas dibuka setelah kandidat lolos & memberi persetujuan, dan Register meminta WhatsApp agar bisa dihubungi perusahaan. Namun tidak ada endpoint persetujuan reveal (`isIdentityRevealed`) maupun mekanisme membuka chat tanpa identitas terlebih dahulu.
   - **Solusi:** Pisahkan `isAnonymous` (mode melamar) dengan `isIdentityRevealed` (status pengungkapan identitas di fase `next_stage`/`accepted`), tambah endpoint `PATCH /applications/:id/reveal-identity` (Job Seeker), dan izinkan chat anonim via `applicationId` sejak tahap `reviewed`/`next_stage`.
2. **Fitur PRD Job Seeker yang Hilang di Frontend:**
   - **Bookmark Job** (User Story #9): Backend (`/bookmarks`) siap, FE belum punya tombol bookmark maupun tab/halaman daftar bookmark.
   - **Profile Completeness & Anonymous Profile Preview** (PRD Hal. 17–18): Backend menghitung `profileCompleteness` dan punya `/users/profile/preview`, FE belum menampilkan progress bar maupun simulasi tampilan profil anonim.
   - **Logout & Settings Job Seeker:** [JobseekerLayout.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/components/layout/JobseekerLayout.jsx) belum memiliki tombol Logout maupun halaman Settings (ubah password / hapus akun).
   - **Kontras Ikon Header Job Seeker:** Tombol Bell dan User di `JobseekerLayout.jsx` memakai `color="#d4cece "` yang nyaris tidak terlihat di background `#FBFAFF`.
3. **Alur Publik Landing Page vs PRD:**
   - PRD meminta menu Navbar `Jobs, Company` dan CTA Hero `"Explore Jobs"` ke halaman Job Listing tanpa perlu login, sedangkan implementasi memaksa semua ke `/login`.
   - **Solusi:** Buka akses rute publik `/jobs`, `/jobs/:id`, `/companies`, `/companies/:id` menggunakan endpoint `/public/jobs` dan `/companies` yang sudah ada.
4. **Search & Sort Pelamar Belum Terpasang di UI Recruiter:**
   - Backend `GET /jobs/:jobId/applicants` sudah mendukung `search`, `status`, `sort`, `order`, namun [ApplicantList.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/pages/recruiter/ApplicantList.jsx) hanya menyediakan filter tab status.
   - [ApplicantDetail.jsx](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/fe-cognijob/src/pages/recruiter/ApplicantDetail.jsx) juga belum menampilkan `awards`, `organizationExperience`, `interests`, `portfolioLink`, dan `profileCompleteness` yang sudah dikirim backend.
5. **Responsivitas Mobile (Kritis Sesuai PRD Hal. 18):**
   - `RecruiterLayout.jsx` dan `JobseekerLayout.jsx` memakai `aside className="w-[260px] fixed"` dan `main className="ml-[260px]"` tanpa breakpoint `md:` maupun tombol drawer hamburger untuk mobile!
   - Banyak grid menggunakan `grid-cols-2`, `grid-cols-3`, `grid-cols-4`, atau `grid-cols-[1fr_220px]` tanpa fallback mobile (`grid-cols-1 md:...`), dan tabel tanpa wrapper `overflow-x-auto`.
   - Landing Page `Hero.jsx` menggunakan `scale-170 -ml-80` pada gambar hero yang rentan menumpuk teks pada layar menengah/kecil.
6. **Sinkronisasi Real-Time Tidak Berjalan:**
   - Backend memanggil `supabase.channel(...).send(...)` tanpa subscriber dan di atas Vercel serverless; FE tidak melakukan polling maupun subscribe.
   - **Solusi:** Terapkan polling interval terkontrol (`10s` di halaman Messages aktif, `30s` di Notifications/Status) atau Supabase Realtime client yang aman untuk `notifications` dan `messages`.

---

## Bagian 4: Temuan P3 — Rendah (Arsitektur, Dead Code, & Kebersihan Repo)

1. **Duplikasi & Dead Code Masif di Backend:**
   - Folder `be-cognijob/src/routes/*` (12 file) dan `be-cognijob/src/schemas/auth.schema.ts` tidak di-mount oleh `src/app.ts` (yang dipakai adalah `src/modules/*`).
   - `be-cognijob/src/modules/messages/message.routes.ts` (496 baris) juga tidak di-mount oleh `src/app.ts` (yang di-mount adalah `conversations.routes.ts`).
   - Folder `be-cognijob/dist/` ikut ter-commit di git dan berisi hasil build lama.
   - `be-cognijob/src/vercel.json` kosong (0 byte).
   - **Perbaikan:** Hapus `src/routes/*`, `src/schemas/*`, `message.routes.ts` (setelah memastikan seluruh fitur penting seperti soft-delete/cursor pagination teradopsi ke `conversations.routes.ts`), hapus `src/vercel.json` kosong, dan keluarkan `dist/` dari git tracking jika build dilakukan oleh Vercel build command.
2. **Dead Code & Console Logs di Frontend:**
   - `PlaceholderPage` di `App.jsx`, catch-all 404 route belum ada.
   - `JobseekerLayout.jsx` breadcrumb mengecek `!isNaN(name)` padahal `jobId` adalah UUID sehingga breadcrumb menampilkan UUID mentah.
   - `ProtectedRoute.jsx` dan `storage.js` mencetak token & fingerprint ke `console.log`, dan `alert()` dipakai sebagai pengganti UI toast/inline error.
   - `font-poppins` dipakai di banyak komponen JSX padahal utility class tersebut belum didefinisikan di `src/index.css` (seharusnya set default `font-family: 'Poppins', sans-serif` secara global di `index.css`).
3. **File Upload Middleware Tanpa Batas Ukuran di Multer:**
   - `be-cognijob/src/middlewares/upload.ts` memakai `multer({ storage: multer.memoryStorage() })` tanpa `limits: { fileSize: ... }`, sehingga file berukuran raksasa tetap masuk ke RAM sebelum ditolak handler. Tambahkan limit ukuran di level Multer.

---

## Bagian 5: Urutan Eksekusi Perbaikan yang Direkomendasikan

1. **Tahap 1 — Darurat Keamanan & Schema DB:** Rotasi seluruh kredensial di `.env.example`, perbaiki `isNull(deletedAt)` + masking `senderName` di `conversations.routes.ts`, perbaiki mount `/ratings` vs `/companies/:id/ratings`, tambahkan invite/verifikasi perusahaan untuk `companyMode: "existing"`, dan sinkronkan skema Drizzle + migrasi.
2. **Tahap 2 — Penyatuan Kontrak API & Auth FE–BE:** Satukan `api.js` (pakai `VITE_API_URL` + 401 interceptor), hapus seluruh `fetch`/`sessionStorage` di `companyServices.js` & `chatServices.js`, perbaiki `authServices.js`, `Login.jsx` (Forgot/Reset Password), dan `Register.jsx`.
3. **Tahap 3 — Perbaikan Flow Inti Rekrutmen (Anonymous Hiring + Lamar + Chat):** Implementasikan 2-fase identity reveal, perbaiki `LamarJob.jsx` (CV asli), `ApplicantDetail.jsx` + `Messages.jsx` + `MessagesJob.jsx`, `Jobs.jsx` (`applicantCount`), dan `DashboardOverview.jsx` (`/jobs/summary`).
4. **Tahap 4 — Penggantian Halaman Mock & Fitur PRD yang Hilang:** Integrasikan `Notif.jsx`, `CompanyProfile.jsx`, `Settings.jsx`, `Companies.jsx` (detail, follow, rating & review), fitur **Bookmark** (`DashboardJobseeker` & `DetailJobListing`), **Profile Completeness & Anonymous Preview**, serta rute publik `/jobs` & `/companies`.
5. **Tahap 5 — Responsivitas Mobile, Design Polish & Quality Gate:** Terapkan drawer mobile pada `RecruiterLayout` dan `JobseekerLayout`, perbaiki grid/tabel responsif sesuai [DESIGN.md](file:///C:/Users/Nadia%20jasmine%20aulia/Downloads/cognijob/DESIGN.md), bersihkan dead code, lalu verifikasi penuh dengan `lint`, `build`, dan `test`.
