DSP MEAL CONTROL V4.1 - OFFLINE TANPA LOGIN / TANPA SUPABASE

UPLOAD KE GITHUB:
- Upload seluruh isi ZIP ini ke root repository GitHub, replace file yang sama, commit ke main.
- JANGAN upload file master CSV ke repository publik.

MASTER CSV:
- File master dibagikan terpisah.
- Setelah aplikasi Vercel dibuka di HP vendor, buka menu Data > pilih CSV master > Impor Master CSV.
- Data karyawan disimpan lokal di browser HP tersebut.

FITUR:
- Tidak ada login vendor.
- Scan QR/NIK, pop-up verifikasi, konfirmasi tahan 1 detik.
- Anti-duplikat lokal per NIK/tanggal/sesi.
- LOKAL hanya SIANG; NONLOKAL PAGI, SIANG, MALAM (sesuai kategori pada CSV).
- Riwayat berhasil dan ditolak, filter sesi, cari nama/NIK, rekap porsi, ekspor transaksi.
- Nama petugas diisi sekali di menu Data dan disimpan lokal.
- Offline-first setelah aplikasi dibuka dan master CSV dimuat.

BATASAN PENTING:
- Semua master dan transaksi hanya tersimpan di browser/perangkat tersebut (localStorage).
- Tidak ada database pusat atau sinkronisasi antar-HP.
- Jika cache/browser dihapus, data lokal bisa hilang. Ekspor riwayat CSV secara rutin dan simpan backup.
- Gunakan satu HP vendor utama agar tidak terjadi duplikasi antar perangkat yang tidak saling terhubung.
- Kamera butuh HTTPS dan browser yang mendukung BarcodeDetector. Jika tidak didukung, input NIK/QR manual tersedia.
- Untuk keamanan data, jangan commit master CSV ke repository publik. Berikan CSV hanya langsung kepada petugas yang berwenang.


PERUBAHAN V4.1
- Konfirmasi makanan sekarang cukup satu kali klik.
- Tombol langsung dinonaktifkan saat transaksi mulai disimpan untuk mencegah klik ganda.
- Validasi duplikat per NIK/tanggal/sesi tetap aktif.
- Cache Service Worker diperbarui agar perangkat mengambil file V4.1.
