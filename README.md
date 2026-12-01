# Eurico Daru Lumintang — Personal Portfolio

Website portofolio statis berbasis HTML, CSS, dan JavaScript, dengan Supabase sebagai backend (PostgreSQL, Auth, dan Storage) serta Cloudflare Pages untuk hosting.

## Isi proyek

- `index.html` — website publik.
- `admin.html` — dashboard admin privat.
- `assets/css/` — desain responsif. `living.css` (website publik) dan `living-admin.css` (admin) adalah lapisan visual "Living Interactive"; hapus link-nya dari HTML untuk kembali ke tampilan sebelumnya.
- `assets/js/visual-effects.js` — efek visual saja (scroll reveal, glow pointer, tilt, ripple, lightbox galeri); tidak menyentuh data maupun Supabase.
- `assets/js/config.js` — konfigurasi Supabase.
- `assets/js/app.js` — mengambil dan menampilkan konten publik serta formulir kontak.
- `assets/js/admin.js` — login admin, CRUD konten, upload file, dan inbox pesan.
- `supabase/setup.sql` — tabel, index, RLS, policies, dan bucket Storage.

## A. Siapkan Supabase

1. Buat project di https://supabase.com/ dan simpan password database di tempat aman.
2. Buka **SQL Editor > New query**.
3. Salin seluruh isi `supabase/setup.sql`, lalu klik **Run**.
4. Buka **Project Settings > API** (atau API Keys). Salin Project URL dan publishable key. Jika dashboard masih menampilkan anon key, key tersebut juga dapat dipakai.
5. Buka `assets/js/config.js`, lalu ganti `SUPABASE_URL` dan `SUPABASE_ANON_KEY` dengan nilai project milikmu.
6. Jangan pernah menaruh `service_role` atau secret key di file frontend, GitHub, atau chat.

## B. Buat akun admin

1. Di Supabase, buka **Authentication > Users**.
2. Tambahkan user admin dengan email milikmu dan password yang kuat. Jangan aktifkan pendaftaran publik.
3. Salin UUID user tersebut.
4. Kembali ke SQL Editor dan jalankan:

```sql
insert into public.admin_users (user_id)
values ('GANTI-DENGAN-UUID-USER-ADMIN');
```

5. Buka **Authentication > URL Configuration** dan tambahkan URL website yang sudah di-deploy ke Site URL / Redirect URLs bila diperlukan.
6. Dashboard admin berada di `/admin.html` (contoh: `https://nama-project.pages.dev/admin.html`).

Akun yang dibuat di Auth belum otomatis menjadi admin. Hanya UUID yang tercatat di `public.admin_users` yang mendapat izin admin melalui RLS.

## C. Jalankan lokal

Karena browser membatasi JavaScript module pada `file://`, jalankan lewat local web server. Contoh dengan Python:

```bash
cd eurico-portfolio
python -m http.server 8000
```

Lalu buka:

- Website: http://localhost:8000
- Admin: http://localhost:8000/admin.html

## D. Deploy ke Cloudflare Pages

1. Buat repository GitHub baru dan upload seluruh isi folder proyek ini.
2. Masuk ke Cloudflare Dashboard > **Workers & Pages** > **Create application** > **Pages** > **Connect to Git**.
3. Pilih repository GitHub.
4. Untuk proyek HTML statis ini, gunakan:
   - Production branch: `main`
   - Framework preset: `None`
   - Build command: kosong atau `exit 0`
   - Build output directory: `.` (root folder repository; upload isi folder proyek, bukan folder pembungkusnya).
5. Deploy. Cloudflare akan memberikan alamat `nama-proyek.pages.dev`.
6. Setiap push/commit baru ke branch utama akan memicu deployment otomatis.

## E. Mengisi portofolio

1. Buka `https://nama-proyek.pages.dev/admin.html`.
2. Login dengan akun admin yang sudah didaftarkan.
3. Pilih menu di sidebar, klik **Add new**, isi informasi, lalu Save.
4. Untuk file PDF/gambar/video, pilih file di bagian upload. File maksimal 10 MB per file sesuai konfigurasi awal.
5. Pastikan opsi **Publish on website** aktif agar item tampil di website publik.

Kategori yang tersedia: `profile`, `experience`, `education`, `skills`, `projects`, `certifications`, `cv`, `gallery`, `hobbies`, `social`.

Untuk Profile, buat satu item dengan:
- Title: nama lengkap.
- Subtitle: headline, misalnya `IT Enthusiast · Network Technician · Informatics Student`.
- Description: bio singkat.
- Location: lokasi umum.
- Image URL atau upload gambar: foto profil.

## Catatan keamanan dan operasional

- RLS diaktifkan untuk tabel publik. Pengunjung hanya bisa membaca konten yang `is_published = true`.
- Pesan kontak dapat dikirim publik, tetapi hanya admin dapat membacanya dan menghapusnya.
- Bucket file dibuat public agar foto/PDF portofolio dapat dilihat pengunjung. Jangan unggah dokumen pribadi atau data sensitif.
- Hanya admin yang tercatat pada `admin_users` dapat mengelola konten dan mengunggah file.
- Jangan pernah commit Supabase `service_role` / secret key. Publishable/anon key memang digunakan di frontend dan keamanannya bergantung pada RLS.
- Form kontak awal ini belum dilengkapi CAPTCHA/rate limiting. Sebelum dipakai secara luas, tambahkan proteksi spam (misalnya Turnstile + Edge Function) dan validasi server-side.
- Penghapusan item tidak otomatis menghapus file lama di Storage; file yang tidak terpakai bisa dibersihkan dari Supabase Storage Dashboard.
- Starter ini tidak menyertakan fitur reset password atau registrasi admin dari halaman publik. Admin dikelola dari Supabase Dashboard.

## Teknologi

HTML5 · CSS3 · Vanilla JavaScript · Supabase JS v2 · PostgreSQL · Cloudflare Pages
