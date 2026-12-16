# Jurnal TK Dharma Wanita Kepung 2 — Mobile Android (`.apk`)

Proyek mobile Android berbasis **Capacitor 7** yang diisolasi sepenuhnya di folder `mobile/` agar **tidak mengganggu kode, build, maupun deployment web Next.js 16** di folder root.

- **App Name**: `Jurnal TK DW Kepung 2`
- **Package ID (`appId`)**: `id.sch.tkdwkepung2.jurnal`
- **Mode**: Hosted Web URL (`server.url`) + Offline fallback (`www/offline.html`) + Native Android shell (icon, splash screen, tombol Back, permission kamera/galeri/mikrofon, dan DownloadManager).

---

## 1. Build `.apk` Otomatis via GitHub Actions (Tanpa Android Studio)

1. Push repository ke GitHub.
2. Buka repository di GitHub → **Settings** → **Secrets and variables** → **Actions**.
3. Pada tab **Secrets** (atau **Variables**), klik **New repository secret** dan tambahkan:
   - Name: `MOBILE_APP_URL`
   - Value: URL produksi web Anda (contoh: `https://tkdharmawanitakepung2.vercel.app`)
4. Buka tab **Actions** → pilih workflow **Build Android APK** → klik **Run workflow** *(Anda juga bisa mengisi `app_url` langsung di form jika ingin mencoba URL lain)*.
5. Tunggu ~3–5 menit hingga selesai, lalu unduh file `.apk` di bagian **Artifacts → `jurnal-tk-android-apk`**.
6. Kirim `jurnal-tk-dw-kepung2-debug.apk` ke HP Android, aktifkan *"Install from unknown sources / Sumber tidak dikenal"*, lalu install.

> **Catatan**: Setiap kali Anda memperbarui aplikasi web di Vercel/server produksi, aplikasi Android akan otomatis menampilkan perubahan terbaru tanpa perlu build ulang `.apk`.

---

## 2. Build `.apk` Secara Lokal (Opsional)

Jika Anda ingin membangun `.apk` langsung di PC Windows (memerlukan **JDK 21** dan **Android SDK / Android Studio**):

```powershell
cd mobile
copy .env.example .env
# Edit mobile/.env dan isi MOBILE_APP_URL dengan URL produksi Anda

npm install
npm run cap:sync
npm run apk:debug:win
```

Hasil `.apk` akan tersimpan di:
`mobile/android/app/build/outputs/apk/debug/app-debug.apk`

### Regenerate Icon & Splash Screen
Jika suatu saat logo sekolah diganti, perbarui `mobile/assets/icon.png` dan `mobile/assets/splash.png`, lalu jalankan:
```powershell
cd mobile
npm run assets:generate
```

---

## 3. Signed Release `.apk` (Untuk Distribusi Resmi / Play Store)

Untuk membuat **Signed Release APK** secara otomatis di GitHub Actions:

1. Buat keystore (membutuhkan `keytool` dari JDK):
   ```bash
   keytool -genkey -v -keystore jurnal-tk-release.keystore -alias jurnaltk -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Konversi file keystore ke Base64:
   ```powershell
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("jurnal-tk-release.keystore")) | Set-Clipboard
   ```
3. Tambahkan 4 Repository Secrets di GitHub (**Settings → Secrets and variables → Actions**):
   - `ANDROID_KEYSTORE_BASE64` — isi Base64 dari langkah 2
   - `ANDROID_KEYSTORE_PASSWORD` — password keystore
   - `ANDROID_KEY_ALIAS` — `jurnaltk`
   - `ANDROID_KEY_PASSWORD` — password key
4. Jalankan ulang workflow **Build Android APK**. Artifact akan otomatis menyertakan `jurnal-tk-dw-kepung2-release.apk`.
