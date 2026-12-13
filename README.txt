DSP MEAL CONTROL V3 - BLUE / SUPABASE / OFFLINE QUEUE

ISI:
- index.html, styles.css: UI biru profesional + navigasi Home / Scan / Riwayat / Data
- app.js: login vendor, pencarian riwayat, filter transaksi berhasil/ditolak, rekap porsi, scan + tahan 1 detik, antrean offline
- config.js: tempat mengisi Supabase Project URL dan anon/public key
- supabase-schema.sql: tabel, RLS, dan RPC validasi transaksi anti-duplikat pusat
- sw.js, manifest.json, ikon PWA

PENTING: INTEGRASI SUPABASE BELUM AKTIF SAMPAI KONFIGURASI DAN SETUP SELESAI.
Jangan upload ke produksi dan jangan dipakai untuk distribusi makan sebelum langkah setup serta pengujian selesai.

SETUP SUPABASE:
1. Buat project Supabase.
2. Buka SQL Editor, jalankan seluruh isi supabase-schema.sql.
3. Buka Project Settings > API, salin Project URL dan anon/public key.
4. Edit config.js: ganti YOUR-PROJECT dan YOUR_SUPABASE_ANON_KEY dengan nilai project milik DSP.
   Jangan pernah menggunakan service_role key pada config.js / browser.
5. Authentication > Providers: aktifkan Email.
6. Authentication > Users: buat akun email/password vendor.
7. Salin UUID user vendor tersebut.
8. Jalankan SQL berikut di SQL Editor, ganti UUID dan nama vendor:
   insert into public.vendor_profiles(user_id,vendor_name,active)
   values ('UUID_AUTH_USER','Vendor Kantin DSP',true);
9. Masukkan master CSV karyawan ke tabel public.employees melalui Table Editor > employees.
   Mapping kolom:
   NIK -> nik
   Nama -> nama
   Departemen -> departemen
   Kategori -> kategori
   Status -> status
   QRToken -> qr_token
   Pastikan kategori hanya LOKAL/NONLOKAL dan status AKTIF/nonaktif sesuai data.
10. Uji login, master, scan, konfirmasi, duplikat, dan sinkronisasi.

UPLOAD GITHUB:
1. Ekstrak ZIP.
2. Upload semua isi ke root repository laporanp2h/dsp-meal-control, replace file yang sama.
3. Commit ke branch main.
4. Vercel deploy otomatis jika repo sudah terhubung.

CARA KERJA:
- Vendor login memakai Supabase Auth.
- Profil vendor harus dibuat di vendor_profiles.
- Master karyawan ditarik dari Supabase saat online. Impor CSV di menu Data hanya memperbarui master lokal perangkat; untuk master pusat, GA harus import ke tabel employees.
- Transaksi baru setelah konfirmasi disimpan lokal dan masuk antrean.
- Saat online, aplikasi memanggil RPC confirm_meal. Constraint unik (NIK, tanggal, sesi) pada database mencegah dua HP menerima transaksi yang sama.
- Scan ditolak disimpan lokal dan disinkronkan melalui log_meal_rejection.
- Riwayat dan pencarian menampilkan data lokal perangkat. Query dashboard pusat lintas vendor/semua perangkat belum dibuat di UI ini.
- Rekap porsi di UI dihitung dari transaksi lokal perangkat; transaksi yang menunggu sinkronisasi juga terlihat. Cocokkan dengan dashboard/database pusat sebelum laporan final.

BATASAN OFFLINE:
- Vendor harus pernah login online terlebih dahulu supaya sesi tersimpan.
- Master perlu berhasil diunduh sebelum jaringan putus.
- Transaksi offline masuk antrean dan disinkronkan saat online.
- Saat offline, satu HP tidak bisa mengetahui transaksi offline yang dibuat HP lain. Jika dua HP offline menerima orang yang sama, konflik akan ditolak ketika disinkronkan oleh server; makanan yang sudah terlanjur diserahkan tidak bisa ditarik kembali. Untuk operasional awal, gunakan satu HP vendor utama.
- CDN Supabase JS memerlukan internet saat pemuatan pertama; untuk offline penuh setelah instalasi perlu bundling library secara lokal / APK Capacitor.
- Kamera membutuhkan HTTPS dan browser yang mendukung BarcodeDetector. Untuk kompatibilitas Android lebih luas, tahap selanjutnya sebaiknya memakai Capacitor Camera/Barcode Scanner plugin.

KEAMANAN:
- Hanya anon/public key yang boleh ada di browser.
- Jangan pernah menaruh service_role key di GitHub atau file JS.
- SQL memakai RLS dan RPC; vendor hanya melihat transaksi/rejection miliknya.
- Siapkan backup CSV transaksi berkala.
- Uji di project Supabase staging terlebih dahulu sebelum data operasional produksi.
