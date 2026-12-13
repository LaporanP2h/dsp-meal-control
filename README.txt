DSP MEAL CONTROL V2 - PAKET PWA UNTUK GITHUB/VERCEL

Upload semua isi ZIP ini ke root repository GitHub (Add file > Upload files), replace file dengan nama sama, lalu Commit changes ke branch main. Hubungkan repository ke Vercel atau tunggu deployment otomatis jika sudah terhubung.

Fitur: scan QR via BarcodeDetector, pop-up identitas, tombol tahan 1 detik, konfirmasi baru menyimpan transaksi, deteksi duplikat lokal, bunyi dan getar, impor/ekspor CSV, cache aset PWA.

PENTING: Ini versi offline-first satu perangkat, belum terhubung Supabase dan belum memiliki sinkronisasi antar-HP. Saat offline, perangkat tidak dapat melihat scan yang terjadi di HP lain. Gunakan satu HP vendor utama. Data disimpan lokal; ekspor log berkala dan jangan hapus data browser sebelum backup. Master CSV harus diimpor di perangkat vendor. Kamera memerlukan HTTPS dan browser yang mendukung BarcodeDetector.

Paket ini belum APK Android. Setelah versi web diuji, tahap berikutnya menambahkan Capacitor dan plugin kamera native untuk membangun APK.
