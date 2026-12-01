# Eurico Daru Lumintang — Personal Portfolio

Website portofolio statis bergaya **Living Interactive Futuristic**: tema gelap dengan gradient neon (navy, electric blue, cyan, violet, aksen magenta), background bergerak, kartu glassmorphism, border animasi, dan micro-interaction. Dibangun dengan HTML, CSS, dan JavaScript murni, dengan Supabase sebagai backend (PostgreSQL, Auth, Storage) dan Cloudflare Pages untuk hosting.

## Struktur proyek

```
eurico-main/
├── index.html                 Website publik
├── admin.html                 Dashboard admin privat (CMS)
├── README.md
├── supabase/
│   └── setup.sql              Tabel, index, RLS, policies, bucket Storage
└── assets/
    ├── css/
    │   ├── style.css          Desain dasar website + admin
    │   ├── living.css         Lapisan visual "Living Interactive" (website publik)
    │   ├── admin.css          Desain dashboard admin
    │   └── living-admin.css   Lapisan visual admin (CSS saja)
    └── js/
        ├── config.js          Konfigurasi Supabase (URL + publishable key)
        ├── supabase.js        Inisialisasi klien Supabase
        ├── app.js             Memuat & menampilkan konten publik, form kontak
        ├── visual-effects.js  Efek visual saja (tidak menyentuh data/Supabase)
        └── admin.js           Login admin, CRUD, upload file, inbox pesan
```

## Section di website publik

Hero · Ticker · About · Experience & Education · Skills & Tools · Featured Projects · Certificates · Gallery & Interests (hobi) · Support My Journey (donate) · Contact (form + link sosial) · Footer.

Konten Experience, Education, Skills, Projects, Certificates, Gallery, Hobbies, Social, dan data Profile/CV dimuat dari Supabase dan dikelola lewat halaman admin.

## Efek visual (ringkas)

- Background hidup: aurora dan gradient blob yang bergerak pelan, serta glow mengikuti pointer (desktop).
- Gradient text animasi, border conic gradient yang berputar, light sweep, dan spotlight pada kartu.
- Tilt 3D ringan pada kartu project dan parallax pada hero (hanya pointer halus/desktop).
- Tombol dengan gradient animasi, glow, ripple, dan feedback saat ditekan.
- Scroll reveal dengan stagger, indikator menu aktif, dan progress bar scroll.
- Lightbox galeri: klik gambar, navigasi panah/swipe, tutup dengan Esc.
- Status form kontak dengan tampilan loading, berhasil, dan gagal.
- Menghormati `prefers-reduced-motion`; animasi berat dijeda saat section keluar layar.

Untuk kembali ke tampilan sebelumnya, hapus tag `<link>` ke `living.css` di `index.html` dan `living-admin.css` di `admin.html`.

## A. Siapkan Supabase

1. Buat project di https://supabase.com/ dan simpan password database di tempat aman.
2. Buka **SQL Editor > New query**.
3. Salin seluruh isi `supabase/setup.sql`, lalu klik **Run**.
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

Library Supabase dimuat dari `https://esm.sh`, jadi koneksi internet diperlukan.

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

Kategori: `profile`, `experience`, `education`, `skills`, `projects`, `certifications`, `cv`, `gallery`, `hobbies`, `social`. Pesan dari form kontak masuk ke menu **Messages**.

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
