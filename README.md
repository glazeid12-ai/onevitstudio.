# ONEVIT STUDIO — Vercel + Supabase (v2)

Website portofolio kreatif berbahasa Indonesia. Next.js menampilkan halaman publik dan dashboard admin, sementara Supabase menyimpan data serta gambar online.

## 1. Buat database Supabase
1. Buka https://supabase.com/dashboard lalu buat **New project**. Simpan kredensial database secara privat.
2. Di project Supabase, buka **SQL Editor** > **New query**.
3. Buka file `supabase/01-SETUP.sql`, salin seluruh isi ke SQL Editor, lalu klik **Run**. Ini membuat tabel, bucket gambar private, aturan keamanan, dan enam contoh karya.
4. Buka **Authentication > Users > Add user**. Pilih membuat user email/password, isi email admin dan password yang kuat, lalu konfirmasi email (gunakan opsi auto-confirm jika tersedia).
5. Buka file `supabase/02-ADMIN.sql`. Ganti teks **EMAIL_ADMIN** dengan email yang sama. Salin isi file ke SQL Editor dan klik **Run**. Hanya akun ini yang boleh mengelola website. Jangan masukkan password ke SQL.
6. Di Authentication, nonaktifkan pendaftaran user baru jika tidak diperlukan. Website memang tidak memiliki halaman registrasi.

## 2. Ganti codingan pada repository GitHub
- Ekstrak ZIP. Di dalam hasil ekstrak, `package.json`, `app/`, `public/`, `lib/`, `supabase/` dan `vercel.json` berada langsung pada folder utama.
- Gunakan kembali repo GitHub yang sebelumnya sudah dipakai untuk ONEVIT. Hapus **kode versi Python lama** dari repo Git (backup dulu jika punya data/karya lokal).
- Masukkan semua isi paket baru ke repo. **Jangan upload satu file ZIP saja**. Jangan buat folder tambahan di dalam repo; file `package.json` harus ada langsung di root repository.
- Jangan upload folder `data/` lama, file database lokal, password, credential Supabase, atau `.env.local`.
- Commit/push ke GitHub. Jika menggunakan GitHub Desktop: open repository, salin isi folder, commit, lalu push.

## 3. Hubungkan Vercel
1. Buka project ONEVIT yang sudah ada di Vercel.
2. Di **Settings > Build and Deployment**:
   - Framework Preset: **Next.js**.
   - Root Directory: **root** (kosong/default, atau titik), selama `package.json` terlihat langsung di root GitHub.
   - Build Command: default `npm run build`.
   - Install Command: default atau `npm ci`.
   - Output Directory: **default otomatis Next.js** (bukan dist, static, atau public).
3. Di dashboard Supabase, copy **Project URL** dan **Publishable key** dari Connect / Project Settings > API Keys.
4. Di Vercel > Settings > Environment Variables, tambahkan dua variabel berikut:

| Name | Value |
|---|---|
| NEXT_PUBLIC_SUPABASE_URL | URL dari Supabase, mis. https://xxxx.supabase.co |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Publishable key dari Supabase (sb_publishable_...) |

Jika project memakai legacy **anon public key** saja, masukkan dengan nama `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` atau `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
**Jangan pernah memakai service_role atau secret key untuk NEXT_PUBLIC.** Publishable / anon key memang boleh digunakan di browser; keamanan data diatur RLS pada SQL.
5. Centang Production dan Preview jika relevan, klik Save, lalu redeploy deployment terbaru melalui Deployments > Redeploy.
6. Buka domain Vercel yang tertera di project, bukan alamat IP lokal.
   - Website: `https://onevitstudio.vercel.app/` (jika domain project masih sama).
   - Admin: `https://onevitstudio.vercel.app/admin`.
7. Login memakai email/password yang dibuat di Supabase. Setelah login, buka Pengaturan dan masukkan kontak asli. Hapus contoh konsep jika tidak ingin menampilkannya.

## 4. Upload karya
Dashboard > Upload karya > pilih gambar JPG/PNG/WEBP > pilih cover > judul, kategori, deskripsi > Simpan draft atau Publikasikan.
- Gambar otomatis dikompresi ke WebP di browser hingga sisi 2000 px. Maksimum 12 gambar per karya dan 8 MB per gambar.
- Draft tidak muncul ke pengunjung. Bucket bersifat private: pengunjung hanya dapat memperoleh URL sementara untuk media dari karya yang dipublikasikan/logo aktif. URL yang telah terbit dapat tetap berlaku hingga satu jam.
- Edit gambar, ganti cover, tandai karya unggulan, kelola kategori, hapus karya, update logo/WA/Instagram/Behance di admin.
- Instagram dan Behance berupa tautan profil, bukan sinkronisasi otomatis.
- Gambar yang sudah tidak dipakai setelah edit/hapus akan dicoba dihapus dari penyimpanan. Upload yang dibatalkan bisa meninggalkan file yang belum dipakai; admin dapat membersihkannya melalui Storage di dashboard Supabase.
- Semua data publikasi baru disimpan di Supabase, tidak perlu upload ulang ke GitHub setiap kali menambah karya.

## Langkah uji sebelum membagikan domain
1. Buka website tanpa login (gunakan Incognito).
2. Login admin, unggah gambar test, simpan draft.
3. Pastikan draft tidak tampil di Incognito.
4. Publikasikan, muat ulang Incognito, buka detail karya dan cek gambar.
5. Coba ubah kontak dan buka tautannya. Hapus karya test bila selesai.

## Pengujian lokal opsional
Node.js 20.9+:
```bash
npm ci
npm test
npm run build
npm run dev
```
Salin `.env.example` sebagai `.env.local` dan isi koneksi Supabase agar fitur admin dapat diuji. Tanpa koneksi, galeri tetap tampil dalam mode contoh dan login admin menjelaskan bahwa Supabase belum disambungkan.

## Troubleshooting
- **404:** pastikan `package.json` di root GitHub dan Framework Preset Next.js. Redeploy, buka URL pada deployment berstatus Ready.
- **Supabase belum disambungkan:** cek dua nama environment variables, lalu redeploy karena variabel NEXT_PUBLIC dimasukkan saat build.
- **Relation does not exist / schema:** jalankan `01-SETUP.sql` pada project yang URL-nya digunakan Vercel.
- **Akun belum diberi izin admin:** cek user Authentication dan jalankan `02-ADMIN.sql` menggunakan email persis sama.
- **Failed to sign in:** periksa email/password/konfirmasi akun di Authentication.
- **Gambar gagal upload atau tampil:** pastikan bucket dan policies terbuat dengan menjalankan setup SQL. Periksa kapasitas dan status proyek Supabase.
- **Karya lama dari versi Python:** tidak otomatis dimigrasikan. Upload ulang melalui admin baru. Jangan menyalin database SQLite atau uploads lama ke GitHub.

## Verifikasi kode
Build produksi Next.js dan empat pengujian helper berhasil pada lingkungan pengembangan. Pengujian terhadap akun Supabase serta deployment Vercel milik Anda memerlukan project, konfigurasi, dan user yang dibuat sendiri. Tidak ada kredensial rahasia yang disertakan.
