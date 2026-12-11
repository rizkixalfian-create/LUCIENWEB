# Panduan Konfigurasi WhatsApp Admin

## Pengaturan Admin

- **Nomor Admin**: Masukkan nomor WhatsApp admin utama di `.env`
- **Nama Admin**: Nama yang akan ditampilkan dalam Live Chat
- **Notifikasi Pesanan**: Bot akan mengirim notifikasi pesanan baru ke admin
- **Balasan Admin**: Admin dapat membalas melalui WhatsApp dan balasan akan diteruskan ke Live Chat website

## Alur Live Chat

1. Pengguna membuat pesanan
2. Website membuat Order ID (contoh: `LC-2026-00001`)
3. Bot WhatsApp mengirim notifikasi pesanan baru ke admin
4. Pengguna membuka halaman Live Chat
5. Admin menerima pesan melalui WhatsApp
6. Admin membalas melalui WhatsApp
7. Balasan admin diteruskan ke Live Chat website
8. Pembeli dapat membalas melalui website
9. Pesan pembeli diteruskan melalui bot WhatsApp ke admin

## Pencegahan Infinite Loop

Sistem mendeteksi tipe pengirim (pembeli, admin, bot, sistem) untuk mencegah loop pengiriman pesan otomatis.
