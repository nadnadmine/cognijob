# DESIGN.md — Sistem Desain Resmi CogniJob

Dokumen ini mendefinisikan **identitas visual, token warna, tipografi, struktur layout, dan pola komponen** yang sudah dibangun pada `fe-cognijob`.  
**Aturan Mutlak untuk AI Agent & Developer:** Saat memperbaiki bug, menyambungkan API, menambahkan fitur yang kurang, atau memperbaiki responsivitas mobile, **pertahankan estetika, palet warna, tipografi, radius, dan karakter komponen ini** tanpa merancang ulang tampilan dari nol. Gunakan dokumen ini juga untuk menyeragamkan inkonsistensi minor antar halaman.

---

## 1. Identitas Visual & Prinsip Desain

- **Karakter:** Bersih, modern, ramah, dan terpercaya untuk platform rekrutmen anonim (*light-lavender / soft-periwinkle SaaS aesthetic* yang dipadukan dengan *deep navy* yang tegas).
- **Nuansa Permukaan:**
  - Halaman publik & autentikasi menggunakan gradasi pastel lilac-ke-periwinkle yang lembut dengan kartu abu-abu muda / putih bertepi halus.
  - Halaman dashboard (Job Seeker & Recruiter) menggunakan kanvas hampir putih bernuansa ungu tipis (`#FBFAFF`), sidebar gelap tegas (`#0B173D`), dan kartu putih atau pastel lembut (`#EAECF9`, `#F4F5F8`, `#EEEDF8`).

---

## 2. Tipografi (Typography)

- **Font Utama:** `'Poppins', sans-serif` (dimuat via Google Fonts di `fe-cognijob/index.html`, bobot `400, 500, 600, 700, 800` serta italic `400, 700`).
- **Aturan Global (`src/index.css`):** Tetapkan `font-family: 'Poppins', sans-serif;` pada `body` sehingga halaman yang memakai class `font-poppins` maupun yang belum memakai inline style tetap konsisten memakai Poppins.

| Peran Teks | Ukuran | Ketebalan | Warna Standar |
| :--- | :--- | :--- | :--- |
| Hero Headline | `30px` – `36px` | `700` (Bold), aksen kata kunci `italic text-[#1E42AC]` | `#0B173D` |
| Section Heading (Landing) | `28px` – `32px` | `700` (Bold) | `#0B173D` |
| Page Title (Dashboard) | `24px` – `28px` (`text-2xl`) | `700` (Bold) | `#0B173D` |
| Card / Section Title | `18px` – `22px` | `700` (Bold) | `#0B173D` atau `#1E42AC` |
| Subheading / Label Section | `14px` – `16px` | `600` – `700` | `#0B173D` atau `#1E42AC` |
| Body Text | `13px` – `15px` | `400` – `500` | `#000000`, `#0B173D/80`, atau `#464555` |
| Muted / Helper / Caption | `11px` – `12px` | `400` – `600` | `#6A6D73`, `#8A95A5`, `#B4B2A9`, `text-gray-400/500` |
| Micro Eyebrow / Table Header | `11px` – `12px` | `700` – `800` (`uppercase tracking-wider/widest`) | `#8A95A5` atau `#B4B2A9` |

---

## 3. Palet Warna Resmi (Color Tokens)

### 3.1. Warna Utama & Aksen Brand
| Token | Hex / Value | Penggunaan Kanonikal |
| :--- | :--- | :--- |
| `brand-navy` | `#0B173D` | Background sidebar dashboard, Footer landing page, tombol CTA utama Auth & Hero, teks judul utama. *(Catatan: seragamkan `#112664`, `#122867`, `#1e2d5a` yang tersebar di beberapa halaman ke `#0B173D` atau gunakan `#112664` hanya untuk avatar inisial perusahaan).* |
| `brand-royal` | `#1E42AC` | Warna aksi interaktif utama: menu aktif sidebar, tombol utama dashboard, border focus/pill filter, tab aktif, link, dan aksen judul italic. *(Seragamkan varian `#1D42AC` dan `#1B3B9B` ke `#1E42AC`).* |
| `brand-royal-hover` | `#153285` | State hover tombol `#1E42AC`. |
| `brand-plum` | `#6B5BAE` | Aksen sekunder untuk identitas anonim, tag nilai perusahaan, border aktif role selection, dan ikon sekunder. |
| `brand-pink` | `#D94A8C` | Aksen ketiga untuk badge "Status real-time" & "Fair Hiring" di Landing Page. |

### 3.2. Warna Background & Permukaan (Surfaces)
| Token | Value | Penggunaan |
| :--- | :--- | :--- |
| `bg-hero-gradient` | `linear-gradient(180deg, #E6CDEE 25.96%, #D6CDEE 50.48%, #CDD6EE 77.88%)` | Background seluruh section Landing Page (`Hero`, `CaraKerja`, `Keunggulan`, `FAQ`) dan halaman Auth (`Login`, `RegisterSelection`, `Register`, `ResetPassword`). |
| `bg-dashboard-canvas` | `#FBFAFF` | Background area konten utama pada `RecruiterLayout` & `JobseekerLayout`. |
| `surface-white` | `#FFFFFF` | Kartu utama dashboard, topbar header, input form. |
| `surface-auth-card` | `#EBECF0` | Kartu modal/container halaman Auth (`Login`, `Register`, `RegisterSelection`). |
| `surface-soft-gray` | `#F4F5F8` | Kartu pada Landing Page (`CaraKerja`, `Keunggulan`, `FAQ`). |
| `surface-lavender-card` | `#EAECF9` / `#EEEDF8` / `#F0EDFA` | Container form Recruiter (`CreateJob`, `EditJob`, `CompanyProfile`), table header `Jobs`/`ApplicantManagement`, dan area pesan/hubungi kami. |
| `surface-chat-canvas` | `#F1F4FF` | Background area chat kanan pada `MessagesJob` (dan selaraskan dengan `Messages` recruiter). |

### 3.3. Warna Border & Garis
- `border-card-blue`: `#CDD6EE` atau `#CFD6F0` (2px atau 1px pada kartu Job Seeker & input Auth)
- `border-subtle`: `rgba(0, 0, 0, 0.05)` (`border-black/5` pada kartu putih & topbar)
- `border-auth-card`: `1px solid rgba(0, 0, 0, 0.5)`

### 3.4. Warna Semantik Status (Wajib Konsisten di Seluruh Halaman)

**Status Lowongan (`job_listings.status`):**
- `published` (**Aktif**): Badge solid `bg-[#10B981] text-white` (atau outline pill `border-[#00D06C] text-[#00D06C] bg-white` di `DashboardOverview`).
- `draft` (**Draft**): Badge `bg-[#7B807D] text-white` *(seragamkan dari `#6366F1` di `ApplicantManagement.jsx` agar konsisten dengan `Jobs.jsx`)*.
- `closed` (**Tutup**): Badge `bg-[#F04E4E] text-white` *(seragamkan dari `#8A95A5` di `ApplicantManagement.jsx`)*.

**Status Lamaran (`recruiter_application_status`):**
| Status | Background Badge | Teks Badge | Border / Garis Progress |
| :--- | :--- | :--- | :--- |
| `submitted` (Submitted) | `#C7DAE6` | `#4D5EA0` | `#4D5EA0` |
| `reviewed` (Reviewed) | `#DBD6F0` | `#A0459A` | `#A0459A` |
| `next_stage` (Next Stage) | `#F1E0AD` | `#6C662F` | `#6C662F` |
| `accepted` (Accepted) | `#D9ECD6` | `#328C4A` | `#328C4A` |
| `rejected` (Rejected) | `#EDAEAE` | `#942D0D` | `#942D0D` |

**Feedback, Peringatan & Rating:**
- Error / Destructive / Delete: `#EF4444`, `#B91C1C`, `#AD4141` dengan soft surface `#FEE2E2`
- Warning Banner (mis. upload CV baru / catatan anonim): bg `#F6EFCF`, border/text `#AC7F1E`
- Success / Verified: bg `#D1FADF` / `#D9ECD6`, text `#027A48` / `#328C4A`
- Info / Anonymous Banner: bg `#EEF2FF`, border/text `#1E42AC`
- Star Rating: `#FACC15` (terisi), `#D1D5DB` (`text-gray-300` kosong)

---

## 4. Layout & Struktur Grid

### 4.1. Landing Page
- **Navbar:** `fixed top-0 left-0 w-full z-50 backdrop-blur-md bg-[#E6CDEE]/10 border-b border-black/50`, tinggi ~72–80px, padding horizontal `px-6 md:px-20 py-4 md:py-5`.
  - Logo kiri: `Cogni` (`#0B173D`) + `Job` (`#1E42AC`), `font-semibold text-xl`.
  - Menu tengah (desktop, hamburger drawer di mobile): link navigasi (`Jobs`, `Company`, `Cara Kerja`, `Keunggulan`, `FAQ`).
  - Aksi kanan: Pill `Masuk` (`bg-[#EBECF0] text-[#0B173D] rounded-full`) & Pill `Daftar` (`bg-[#0B173D] text-[#CDD6EE] rounded-full`).
- **Kontainer Section:** `max-w-[1280px] mx-auto w-full px-6 md:px-16`, padding vertikal `py-16 md:py-20`.
- **Grid Kartu Landing:** `grid-cols-1 md:grid-cols-3 gap-6` (wajib responsif di mobile).
- **Footer:** `bg-[#0B173D] text-[#B9C4E5]`, logo `CogniJob` di dalam pill kotak putih `bg-white rounded-lg px-4 py-2`.

### 4.2. Authentication Pages (`/login`, `/register`, `/register/:role`, `/reset-password`)
- **Canvas:** `min-h-screen w-full flex items-center justify-center px-4 py-8` dengan `bg-hero-gradient`.
- **Card Auth:** `w-full max-w-[420px]` (Login/Reset) atau `max-w-md`/`max-w-lg` (Register/Role Selection), `bg-[#EBECF0]`, `border: 1px solid rgba(0,0,0,0.5)`, `box-shadow: 0px 4px 4px rgba(0,0,0,0.25)`, `rounded-[20px]` (atau `rounded-[30px]` pada `RegisterSelection`).
- **Tombol Back:** Panah kiri `#0B173D` di pojok kiri atas card (`top-6 left-6`).

### 4.3. Dashboard Shell (`RecruiterLayout` & `JobseekerLayout`)
- **Sidebar Desktop (`md:flex`):** Lebar tetap `w-[260px]`, posisi `fixed h-full`, background `#0B173D`, teks putih.
  - Header brand: `h-[80px] px-6 flex items-center border-b border-white/10`, teks `CogniJob` `text-2xl font-bold text-white`.
  - Section label: `text-[11px] font-extrabold text-[#8A95A5] (atau white/60) uppercase tracking-widest`.
  - Menu item: `flex items-center gap-3 px-4 py-3 rounded-xl text-[14px] font-medium`.
    - Active state (seragamkan untuk kedua role): `bg-[#1E42AC] text-white shadow-md`.
    - Inactive state: `text-white/70 hover:bg-white/10 hover:text-white`.
  - Logout item: Tersedia di **kedua** layout (di bawah section Account / bawah menu) dengan hover `hover:bg-red-500/20 hover:text-red-400`.
- **Sidebar Mobile (`< md`):** Tersembunyi di luar layar dan dibuka lewat tombol hamburger di Topbar sebagai slide-over drawer (`z-50`) dengan backdrop gelap (`bg-black/40`). `main` menggunakan `md:ml-[260px]` (bukan `ml-[260px]` permanen!).
- **Topbar Header:** `h-[80px] bg-white px-4 md:px-8 flex justify-between items-center border-b border-black/5 sticky top-0 z-40 shadow-sm`.
  - Kiri: Breadcrumb `text-[16px] md:text-[18px] font-bold` (`#B4B2A9` untuk induk, `#0B173D` untuk halaman aktif; tampilkan judul yang terbaca manusia, **jangan pernah tampilkan UUID mentah**).
  - Kanan (Recruiter): Pill CTA `+ Buat job` (`bg-[#0B173D] hover:bg-[#1E42AC] text-white rounded-full h-10 px-5 text-[13px] font-semibold`).
  - Kanan (Job Seeker): Tombol ikon bulat `w-10 h-10 rounded-full` untuk Notifications (dengan badge dot/unread count!) & Profile. **Perbaikan kontras:** ikon memakai `text-[#0B173D]` saat tidak aktif (`bg-[#FBFAFF] border-[#0B173D]/20`) dan `text-white` saat aktif (`bg-[#0B173D]`).
- **Area Konten Utama:** `w-full max-w-[1000px] lg:max-w-[1200px] mx-auto px-4 md:px-8 pt-6 md:pt-8 pb-10`.

---

## 5. Pola Komponen UI (Component Anatomy)

1. **Buttons:**
   - *Primary Pill (Landing/Topbar):* `rounded-full bg-[#0B173D] hover:bg-[#1E42AC] text-white font-semibold`
   - *Primary Action (Dashboard/Auth):* `rounded-xl (atau rounded-lg) bg-[#1E42AC] (atau #0B173D di Auth) hover:bg-[#153285] text-white font-semibold px-6 py-2.5`
   - *Outline Secondary:* `rounded-xl / rounded-lg border border-[#1E42AC] text-[#1E42AC] bg-white hover:bg-[#1E42AC] hover:text-white font-semibold`
   - *Danger Outline / Solid:* `border-[#EF4444]/[#B91C1C]` atau `bg-[#B91C1C] text-white`
2. **Cards:**
   - *Standard Dashboard Card:* `bg-white rounded-[20px] (atau rounded-2xl) border-2 border-[#CDD6EE]` (Job Seeker) atau `border border-black/5 shadow-sm` (Recruiter).
   - *Avatar Inisial Perusahaan:* Kotak `w-12 h-12 rounded-xl bg-[#112664] text-white font-bold flex items-center justify-center` (tampilkan `<img>` logo perusahaan jika `logoUrl` tersedia, fallback ke 2 huruf inisial).
3. **Inputs, Selects & Textareas:**
   - *Auth Input:* `h-[44px] bg-white rounded-[8px] border border-[#CFD6F0] shadow-[0px_4px_4px_rgba(0,0,0,0.25)] px-3/4 flex items-center gap-3` dengan ikon kiri `16–18px` dan toggle eye `lucide-react` untuk password.
   - *Dashboard Form Input:* `bg-white rounded-xl / rounded-lg border border-gray-200 (atau border-black/5 shadow-sm) px-4 py-2.5 text-[14px] text-[#0B173D] focus:outline-none focus:ring-2 focus:ring-[#1E42AC]/30`.
   - *Filter Pill Select:* `h-[36px] rounded-full bg-white border border-[#1E42AC] text-[#1E42AC] text-[13px] font-semibold px-4 pr-8 appearance-none`.
4. **Tables (`Jobs`, `ApplicantManagement`, `ApplicantList`):**
   - Selalu bungkus dengan `<div className="overflow-x-auto">` di dalam container `bg-white rounded-2xl border border-black/5 shadow-sm`.
   - Header: `bg-[#F0EDFA]` atau `bg-gray-50`, teks `text-[13px]–[14px] font-bold text-[#0B173D]`.
5. **Tabs:**
   - Garis bawah container `border-b border-gray-200`, tab aktif memakai `text-[#1E42AC] border-b-2 border-[#1E42AC] font-bold/semibold`, non-aktif `text-gray-400`.
6. **Modals (Konfirmasi Hapus / Batal / Sukses):**
   - Overlay: `fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center px-4`.
   - Box: `bg-white rounded-[20px]–[24px] p-8 max-w-[420px]–[450px] w-full shadow-2xl text-center`, dilengkapi ikon lingkaran status (merah untuk konfirmasi destruktif, hijau `CheckCircle` untuk sukses) dan 2 tombol (`Batal/Kembali` outline & tombol aksi utama).
7. **Chat Layout (`MessagesJob` & `Messages`):**
   - Split pane 2 kolom (`flex h-[calc(100vh-80px)]`): daftar percakapan kiri `w-full md:w-[350px] border-r border-black/10 bg-white` dan ruang chat kanan `flex-1 bg-[#F1F4FF]` (di mobile: tampilkan list atau room aktif dengan tombol back).
   - Bubble pengirim (kanan): `bg-[#1E42AC] text-white rounded-2xl rounded-tr-none`.
   - Bubble lawan bicara (kiri): `bg-white text-[#0B173D] border border-[#1E42AC]/30 rounded-2xl rounded-tl-none`.
8. **Aset & Ikon:**
   - Pertahankan aset ilustrasi lokal yang sudah ada di `src/assets/LandingPages/*`, `src/assets/AuthPages/*`, dan `src/assets/DashboardPages/*`.
   - **Dilarang** menaruh URL gambar eksternal acak (seperti URL Unsplash hardcoded di `Companies.jsx`); gunakan aset lokal, `logoUrl` dari API, atau placeholder SVG lokal (`DetailJobListing.jsx` sudah punya SVG kota yang rapi).
   - Ikon UI modern menggunakan `lucide-react`.

---

## 6. Aturan Penyeragaman Desain Saat Perbaikan

1. **Jangan ubah tema warna (`#0B173D`, `#1E42AC`, `#FBFAFF`, `#CDD6EE`, gradasi `#E6CDEE → #CDD6EE`)** saat memperbaiki fitur.
2. **Perbaiki kontras teks yang cacat** (seperti ikon `#d4cece` di header Job Seeker).
3. **Hilangkan `alert()`/`confirm()` browser native** di alur form/auth/delete dan gunakan komponen modal atau banner inline bergaya kartu CogniJob yang sudah ada di `LamarJob.jsx`, `Jobs.jsx`, `EditProfileForm.jsx`, dan `Settings.jsx`.
4. **Pastikan semua grid multi-kolom memiliki breakpoint responsif** (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3/4`) agar konsisten dengan syarat mobile PRD tanpa mengubah tampilan desktop.
