# AM Preset Finder — MTProto Sync

Perintah WhatsApp (khusus grup): `.preset nama lagu`
Sumber: `@presetdizzy` melalui Telegram MTProto.

## Setup pertama kali

1. Jalankan `npm install` dari Console server.
2. Jalankan `npm run preset:login`.
3. Masukkan API ID, API Hash, nomor Telegram, OTP, dan password 2FA bila diminta langsung di Console server.
4. Setelah muncul `LOGIN MTProto BERHASIL`, restart Lucien Bot.

Kredensial dan sesi disimpan di `.secrets/`, tidak boleh dibagikan, dan dikecualikan dari backup ZIP.

## Sinkronisasi

- Menggunakan riwayat MTProto (`getMessages`, berbasis `messages.getHistory`) dalam batch 100 pesan.
- Maksimal 3 halaman per siklus; jeda antarhalaman.
- Cursor ID pesan disimpan setelah setiap halaman agar pemindaian dapat dilanjutkan setelah restart.
- Memeriksa 100 pesan terbaru secara berkala.
- ID postingan menjadi kunci deduplikasi.
- Database dan cursor disimpan di `database/additional/am_presets.json` dan ikut backup.

## Perintah

- `.preset nama` — mencari preset.
- `.preset status` — melihat progres dan error terakhir.
- `.preset sync` — memulai satu batch sinkronisasi.

## Batasan

Akun Telegram harus dapat mengakses channel. Pesan yang dihapus atau tidak tersedia untuk akun tersebut tidak dapat dipulihkan. Telegram dapat menerapkan `FLOOD_WAIT`; sistem harus menunggu sesuai instruksi Telegram. Tidak semua pesan adalah preset: entri database hanya dibuat jika ditemukan judul dan tautan Alight Motion.
