# Eurico Daru Lumintang — Personal Portfolio

Website portofolio statis bergaya **Living Interactive Futuristic**: tema gelap dengan gradient neon (navy, electric blue, cyan, violet, aksen magenta), background bergerak, kartu glassmorphism, border animasi, dan micro-interaction. Dibangun dengan HTML, CSS, dan JavaScript murni, dengan Supabase sebagai backend (PostgreSQL, Auth, Storage) dan Cloudflare Pages untuk hosting.

## Struktur proyek

```
eurico-main/
├── index.html            Beranda / dashboard
├── about.html  experience.html  education.html  skills.html  tools.html
├── projects.html (Project Teknologi)  visual-projects.html  certificates.html
├── gallery.html  hobbies.html  music.html  chat.html  donate.html  contact.html
├── admin.html            Dashboard admin (CMS)
├── supabase/
│   ├── setup.sql                  Skema awal
│   └── 002_pages_music_chat.sql   WAJIB dijalankan: kategori baru, ikon, audio, live chat
└── assets/
    ├── css/ style.css · living.css · pages.css (baru) · admin.css · living-admin.css
    └── js/  site.js (router halaman + renderer) · data.js · icons.js · player.js (musik)
             chat.js (live chat) · util.js · visual-effects.js · admin.js · config.js · supabase.js
```

`app.js` lama digantikan `site.js`. Navigasi antarhalaman memakai "navigasi halus" (isi halaman diganti tanpa reload) sehingga **musik tidak berhenti** saat pengunjung pindah halaman. Bila navigasi halus gagal, browser otomatis memuat halaman biasa.

## Halaman publik

Beranda (dashboard: statistik, tile ke semua halaman, ringkasan tiap halaman — About, Experience, Education, Skills, Tools, project, sertifikat, gallery, hobi, musik, chat, kontak, donate) · About · Experience · Education · Skills · Tools · Project Teknologi · Project Visual · Sertifikat · Gallery · Hobi · Music · Live Chat · Donate · Contact. Menu lengkap ada di tombol **Menu** (kanan atas).

Experience, Education, Skills, Tools, Sertifikat, Hobi, dan Contact menampilkan **preview foto** (klik untuk memperbesar) dan **ikon** per item.

## Ikon

Kolom **ICON** di admin menerima: kunci bawaan (mis. `github`, `network`, `cpu`, `linkedin`, `instagram`, `music`; daftar muncul sebagai saran), emoji/teks pendek (mis. `🛰`), atau URL gambar (untuk logo resmi). Jika kosong, ikon otomatis menyesuaikan kategori (di Contact, dideteksi dari URL). Ikon media sosial bawaan berbentuk sederhana, bukan logo resmi.

## Music

Admin > **Music** > Add new: TITLE = judul, SUBTITLE = artis, foto = cover, file audio (MP3/OGG/WAV, maks. 20 MB) diunggah atau tempel URL audio di FILE URL. Pengunjung memakai pemutar di bagian bawah layar (putar/jeda, next/prev, acak, ulangi, volume, kecilkan). Browser tidak mengizinkan musik berbunyi otomatis, jadi pengunjung harus menekan putar. Posisi lagu dan volume diingat di browser.

Pastikan kamu memiliki hak/lisensi untuk memutar dan mengunggah lagu yang dipakai.

## Live Chat

Chat publik berbasis Supabase Realtime (dengan polling cadangan) dan penghitung pengunjung online. Pembatas anti-spam dasar ada di database (maks. 12 pesan/menit per perangkat). Admin bisa membalas (berlabel ADMIN) dan menghapus pesan di admin > **Live Chat**. Pesan chat bersifat publik, tanpa login pengunjung; belum ada moderasi otomatis atau CAPTCHA.

## Efek visual (ringkas)

- Background hidup: aurora dan gradient blob yang bergerak pelan, serta glow mengikuti pointer (desktop).
- Gradient text animasi, border conic gradient yang berputar, light sweep, dan spotlight pada kartu.
- Tilt 3D ringan pada kartu project dan parallax pada hero (hanya pointer halus/desktop).
- Tombol dengan gradient animasi, glow, ripple, dan feedback saat ditekan.
- Scroll reveal dengan stagger, indikator menu aktif, dan progress bar scroll.
- Lightbox galeri: klik gambar, navigasi panah/swipe, tutup dengan Esc.
- Status form kontak dengan tampilan loading, berhasil, dan gagal.
- Menghormati `prefers-reduced-motion`; animasi berat dijeda saat section keluar layar.


## A. Siapkan Supabase

1. Buat project di https://supabase.com/ dan simpan password database di tempat aman.
2. Buka **SQL Editor > New query**.
3. Salin seluruh isi `supabase/setup.sql`, lalu klik **Run**. Jika project sudah berjalan, lewati langkah ini.
3b. Buat query baru, salin isi `supabase/002_pages_music_chat.sql`, lalu **Run** (aman diulang; data lama tidak dihapus).
4. Buka **Project Settings > API** (atau API Keys). Salin Project URL dan publishable key. Jika dashboard masih menampilkan anon key, gunakan key tersebut.
5. Buka `assets/js/config.js`, lalu isi `SUPABASE_URL` dan `SUPABASE_ANON_KEY`.
6. Jangan pernah menaruh `service_role` atau secret key di file frontend, GitHub, atau chat.

## B. Buat akun admin

1. Di Supabase, buka **Authentication > Users**.
2. Tambahkan user admin dengan email milikmu dan password yang kuat. Jangan aktifkan pendaftaran publik.
3. Salin UUID user tersebut.
4. Di SQL Editor, jalankan:

```sql
insert into public.admin_users (user_id)
values ('GANTI-DENGAN-UUID-USER-ADMIN');
```

5. Buka **Authentication > URL Configuration** dan tambahkan URL website yang sudah di-deploy ke Site URL / Redirect URLs bila diperlukan.
6. Dashboard admin berada di `/admin.html` (contoh: `https://nama-project.pages.dev/admin.html`).

Akun di Auth belum otomatis menjadi admin. Hanya UUID yang tercatat di `public.admin_users` yang mendapat izin admin melalui RLS.

## C. Jalankan lokal

JavaScript module tidak berjalan lewat `file://`, jadi gunakan local web server:

```bash
cd eurico-main
python -m http.server 8000
```

- Website: http://localhost:8000
- Admin: http://localhost:8000/admin.html

Gunakan server lokal agar halaman bersih (`/about` atau `about.html` keduanya jalan di Cloudflare Pages). Library Supabase dimuat dari `https://esm.sh`, jadi koneksi internet diperlukan.

## D. Deploy ke Cloudflare Pages

1. Buat repository GitHub baru dan upload **isi** folder `eurico-main` (bukan folder pembungkusnya).
2. Cloudflare Dashboard > **Workers & Pages** > **Create application** > **Pages** > **Connect to Git**.
3. Pilih repository, lalu gunakan:
   - Production branch: `main`
   - Framework preset: `None`
   - Build command: kosong atau `exit 0`
   - Build output directory: `.`
4. Deploy. Setiap push ke branch utama memicu deployment otomatis.

## E. Mengisi konten lewat admin

1. Buka `/admin.html` dan login dengan akun admin.
2. Pilih menu di sidebar, klik **Add new**, isi data, lalu Save.
3. Upload file (gambar/PDF/video) lewat bagian upload. Maksimal 10 MB per file.
4. Aktifkan **Publish on website** agar item tampil di website publik.

Kategori: `profile`, `experience`, `education`, `skills`, `tools`, `projects` (Project Teknologi), `visual_projects`, `certifications`, `cv`, `gallery`, `hobbies`, `social` (Contact), `music`. Di form edit ada pilihan **Kategori** untuk memindahkan item (mis. dari Skills ke Tools). Pesan dari form kontak masuk ke menu **Messages**.

Untuk **Profile**, buat satu item:
- Title: nama lengkap.
- Subtitle: headline, misalnya `IT Enthusiast · Network Technician · Informatics Student`.
- Description: bio singkat (dipakai di hero dan About).
- Location: lokasi umum.
- Image URL atau upload: foto profil.

Catatan: gambar hanya diterima jika URL-nya `http`/`https` (URL hasil upload Supabase sudah memenuhi).

## Keamanan dan operasional

- RLS aktif. Pengunjung hanya membaca konten dengan `is_published = true`.
- Pesan kontak bisa dikirim publik, tetapi hanya admin yang dapat membaca dan menghapusnya.
- Bucket file bersifat public; jangan unggah dokumen pribadi atau data sensitif.
- Hanya UUID di `admin_users` yang dapat mengelola konten dan mengunggah file.
- Form kontak belum memiliki CAPTCHA/rate limiting. Tambahkan proteksi spam (misalnya Turnstile + Edge Function) sebelum dipakai luas.
- Menghapus item tidak menghapus file lamanya di Storage; bersihkan manual lewat Supabase Storage Dashboard.
- Tidak ada reset password atau registrasi admin dari halaman publik; admin dikelola dari Supabase Dashboard.

## Teknologi

HTML5 · CSS3 · Vanilla JavaScript · Supabase JS v2 · PostgreSQL · Cloudflare Pages
