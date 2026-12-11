# Panduan Deployment Pterodactyl

## Konfigurasi Server

- **Node.js Version**: 20.x atau kompatibel
- **Startup Command**: `node index.js`
- **Port Aplikasi**: 3000 (platform web) dan port bot sesuai konfigurasi
- **Environment**: Tambahkan semua variabel `.env` melalui panel Pterodactyl

## Integrasi Pterodactyl API

1. Buat API Key (Application) di panel Pterodactyl admin
2. Simpan Application API Key dan Client API Key di `.env`
3. Masukkan Server ID dan Node ID
4. Pastikan endpoint Pterodactyl URL dapat diakses dari backend

## Persistent Storage

- Gunakan volume persisten untuk folder `database/` dan `lucien-platform/database/`
- Pastikan `session_path` untuk setiap sesi WhatsApp tersimpan persisten
- Konfigurasi backup otomatis menggunakan cron atau layanan backup panel

## Graceful Shutdown

Proses bot menangani sinyal `SIGTERM` dan `SIGINT` untuk menutup database dengan aman sebelum keluar.
