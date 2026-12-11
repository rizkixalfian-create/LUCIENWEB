# ANTI RANJAU (modul tambahan)

Modul ini ditambahkan tanpa mengganti file fitur lama. Data tersimpan terpisah di `database/additional/anti_ranjau.json`.

## Konfigurasi AI di panel

Tambahkan environment variable berikut pada Startup/Environment panel:

- `GEMINI_API_KEY` = API key Gemini BARU (jangan gunakan key yang pernah dibagikan di chat).
- `GEMINI_MODEL` = `gemini-2.5-flash` (opsional; bisa diganti ke model audio Gemini yang tersedia di project Google AI Studio).

Restart bot setelah menyimpan environment variable. `.antiranjau auto on` akan ditolak jika `GEMINI_API_KEY` belum tersedia.

## Perintah

- `.antiranjau on` / `.antiranjau off`
- `.antiranjau kick on` / `.antiranjau kick off`
- `.antiranjau auto on` / `.antiranjau auto off`
- Reply stiker bersuara: `.setranjau`, `.bukanranjau`, `.cekranjau`
- `.listranjau`
- Owner: `.hapusranjau <no>` / `.hapusranjau semua`
- Owner: `.setranjau grup` (menandai mode daftar grup lokal)

## Catatan teknis dan batasan

1. Pemeriksaan hanya berlaku pada stiker yang proto WhatsApp-nya benar-benar memuat `stickerMessage.audioMessage`.
2. Pencocokan memakai SHA-256 byte audio yang diunduh. Ini mendeteksi audio identik byte-per-byte; audio yang sama tetapi di-encode ulang dapat memiliki hash berbeda. Ini bukan acoustic/perceptual fingerprint.
3. AI memeriksa audio baru hanya jika `auto on`; hasil positif dengan confidence minimal 0.80 otomatis dimasukkan ke daftar grup. Jika Gemini gagal, pesan tidak otomatis dihapus berdasarkan AI (fail-open), agar gangguan API tidak menghapus konten yang belum dinilai.
4. Model bisa salah menilai. Admin dapat membalas stiker dengan `.bukanranjau` untuk membuat pengecualian hash pada grup tersebut.
5. Bot harus menjadi admin grup dan memiliki izin menghapus pesan/mengeluarkan anggota. Admin grup, owner, dan pesan dari bot dikecualikan.
6. Pengujian end-to-end WhatsApp memerlukan server bot aktif dan contoh stiker audio asli. Pemeriksaan sintaks tidak membuktikan operasi hapus/kick atau unduhan media berhasil di server.
7. `kick off`: peringatan pada pelanggaran pertama dan kedua, kick pada ketiga. `kick on`: kick langsung setelah pesan dihapus.

## Keamanan

Jangan menaruh API key di source code, ZIP, GitHub, atau chat. Simpan hanya sebagai environment variable di panel.


## Gambar .allmenu dan backup

- Gambar `.allmenu` berada di `database/assets/allmenu.jpg` dan sudah diganti dengan gambar Lucien Bot yang diberikan pengguna.
- Proses backup project menggunakan `createBackup()` memasukkan folder `database/assets/` dan `database/additional/`, sehingga gambar menu serta data ANTI RANJAU ikut masuk arsip backup.
- Backup Telegram otomatis mengikuti konfigurasi `AUTO_BACKUP` yang sudah ada. Isi `TELEGRAM_BOT_TOKEN` dan `TELEGRAM_CHAT_ID` melalui Environment Variables panel. Jangan menaruh token Telegram di source code.
- Environment variables yang digunakan: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, dan `GEMINI_API_KEY` (untuk penilaian AI ANTI RANJAU).


## Backup kode fitur dan data

Fitur ANTI RANJAU berada di `handle/anti_ranjau.js`, sedangkan daftar hash, pengecualian, dan pengaturan grup berada di `database/additional/anti_ranjau.json`.
Proses pembentukan ZIP sekarang menyertakan folder `handle/`, `plugins/`, dan `database/additional/` secara eksplisit. Dengan begitu handler anti-link, handler moderasi lain, ANTI RANJAU, serta data tambahannya ikut masuk ke backup Telegram dan backup manual.

## AM PRESET FINDER

- Perintah grup: `.preset nama lagu` (contoh: `.preset rechazame`).
- Sumber: preview publik `https://t.me/s/presetdizzy`.
- Hasil yang dikenali: link preset Alight Motion, XML Google Drive, font, dan link promosi jika tersedia di posting.
- Cache lokal: `database/additional/am_presets.json` dan ikut dibawa ke backup.
- Pembaruan dilakukan saat pencarian jika cache lebih lama dari 10 menit.
- Tidak memerlukan login akun Telegram atau API ID/API Hash. Namun `t.me/s` adalah halaman web publik, bukan API resmi; jika Telegram mengubah halaman atau membatasi akses, pembaruan bisa gagal sementara.
