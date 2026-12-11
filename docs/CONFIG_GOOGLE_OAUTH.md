# Panduan Konfigurasi Google OAuth

1. Kunjungi [Google Cloud Console](https://console.cloud.google.com/)
2. Buat proyek baru (atau pilih proyek yang sudah ada)
3. Aktifkan **Google+ API** atau **People API**
4. Masuk ke **Credentials** > **Create Credentials** > **OAuth Client ID**
5. Pilih **Web application**
6. Tambahkan **Authorized JavaScript Origins**:
   - `http://localhost:3000`
   - `https://lucien.host`
7. Tambahkan **Authorized Redirect URIs**:
   - `http://localhost:3000/auth/google/callback`
   - `https://lucien.host/auth/google/callback`
8. Salin **Client ID** dan **Client Secret** ke `.env`

## Variabel .env

```
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
GOOGLE_CALLBACK_URL=http://localhost:3000/auth/google/callback
```

## Catatan Keamanan

- Jangan menyimpan Client Secret di frontend
- Gunakan HTTPS di produksi
- Batasi akses OAuth hanya untuk domain yang valid
