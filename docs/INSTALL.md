# LUCIEN BOT PLATFORM — Panduan Instalasi

## Prasyarat

- Node.js >= 20.x
- NPM atau Yarn
- Akses ke server (Pterodactyl atau VPS)
- WhatsApp Admin Number
- Google OAuth Client ID dan Secret

## Langkah Instalasi

1. **Ekstrak arsip bot asli**
   - Pastikan file `index.js`, `autoresbot.js`, `config.js`, `package.json`, dan folder `plugins/` tetap utuh.

2. **Instal dependensi bot**
   ```bash
   npm install
   ```

3. **Instal dependensi platform**
   ```bash
   npm install express passport passport-google-oauth20 express-session sqlite3 sqlite cors socket.io
   ```

4. **Konfigurasi lingkungan**
   - Salin `.env.example` ke `.env`
   - Isi semua variabel yang diperlukan

5. **Inisialisasi database**
   ```bash
   node lucien-platform/database/init.js
   ```

6. **Jalankan bot**
   ```bash
   npm start
   ```

7. **Jalankan platform web**
   ```bash
   node lucien-platform/server.js
   ```

8. **Akses dashboard**
   - User: `http://localhost:3000`
   - Admin Panel: `http://localhost:3000/admin`

## Struktur Direktori

```
LUCIEN/
├── index.js                 # Entry point bot utama
├── autoresbot.js
├── config.js
├── strings.js
├── package.json
├── plugins/                  # Semua plugin bot asli
├── dashboard/                # Dashboard bawaan bot
├── database/                 # Database bot asli
├── lucien-platform/          # Backend platform baru
│   ├── server.js
│   ├── routes/
│   ├── controllers/
│   ├── services/
│   └── database/
└── lucien-web/               # Frontend platform
```

## Backup

Sebelum modifikasi, salin seluruh direktori ke lokasi backup.
