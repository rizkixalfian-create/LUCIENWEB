# Panduan Konfigurasi Cloudflare

## Persyaratan

- Akun Cloudflare
- Domain yang sudah terhubung ke Cloudflare
- API Token dengan izin minimum: Zone:Read, DNS:Edit

## Membuat API Token

1. Masuk ke Cloudflare Dashboard
2. Klik **Profile** > **API Tokens** > **Create Token**
3. Pilih **Custom token**
4. Berikan izin:
   - **Zone**: Read
   - **DNS**: Edit
5. Batasi akses ke Zone ID yang diperlukan
6. Salin token ke `.env`

## Variabel .env

```
CLOUDFLARE_API_TOKEN=your_api_token
CLOUDFLARE_ZONE_ID=your_zone_id
```

## Konfigurasi DNS Domain

- **CNAME**: `www` -> target server web
- **TXT**: `lucien-verify` -> `lucien-verification=TOKEN_UNIK`
- Setiap domain menghasilkan nilai unik untuk verifikasi
- Status domain diperiksa secara berkala
