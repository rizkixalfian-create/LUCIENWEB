# LUCIEN BOT PLATFORM

**Nama Proyek:** LUCIEN BOT PLATFORM  
**Nama Arsip Final:** `LUCIEN-BOT-PLATFORM.zip`  
**Developer:** Lucien (Lucienskiy) — lucienexe.id@gmail.com  
**Website Developer:** https://lucienexe-portofolio.vercel.app  
**Copyright:** © 2026 Lucienexe. All Rights Reserved.

---

## Ringkasan

LUCIEN adalah platform pengelolaan WhatsApp Bot dengan dua layanan utama:
- **Sewa Bot** — Penyewaan bot WhatsApp dengan paket fleksibel
- **Jadi Bot** — Sistem gratis untuk menjadikan nomor WhatsApp sebagai bot pribadi

Platform ini mempertahankan **seluruh source code bot asli** (`index.js`, `autoresbot.js`, `plugins/`, dll.) dan menambahkan sistem web modern secara modular.

---

## Fitur Utama

- Multi-session WhatsApp Bot
- Sewa Bot dengan pembayaran manual
- Jadi Bot (Free & Premium)
- Live Chat Admin dua arah melalui WhatsApp
- Admin Panel lengkap
- Pterodactyl Integration
- Cloudflare DNS Management
- Terminal Monitoring
- Google OAuth Authentication
- Feature Permission System

---

## Struktur Project

```
LUCIEN/
├── index.js                     # Entry point bot utama (ASLI)
├── autoresbot.js
├── config.js
├── package.json                 # Dependensi bot + platform
├── plugins/                     # Semua plugin asli (ASLI)
├── dashboard/                   # Dashboard bawaan bot (ASLI)
├── database/                    # Database bot asli (ASLI)
├── lucien-platform/             # Backend web platform
├── lucien-web/                  # Frontend web platform
├── docs/                        # Dokumentasi lengkap
└── .env.example                 # Contoh konfigurasi
```

---

## Perhatian Penting

Script bot asli bersifat **gratis dan tidak boleh diperjualbelikan** dalam bentuk apa pun sesuai ketentuan lisensi asli. Platform LUCIEN memisahkan biaya layanan (sewa, premium, infrastruktur, dukungan) dari hak penggunaan source code bot sesuai ketentuan lisensi.

---

## Panduan Cepat

1. `npm install`
2. Salin `.env.example` ke `.env` dan isi
3. `node lucien-platform/database/init.js`
4. `node index.js` (bot)
5. `node lucien-platform/server.js` (platform web)

Lihat `docs/INSTALL.md`, `docs/DEPLOY_PTERODACTYL.md`, `docs/CONFIG_GOOGLE_OAUTH.md`, `docs/CONFIG_WHATSAPP_ADMIN.md`, dan `docs/CONFIG_CLOUDFLARE.md` untuk detail lengkap.
