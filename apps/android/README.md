# NUSA TV untuk Android

Aplikasi Android resmi NUSA TV dibungkus dengan **Capacitor 7** dari aplikasi web yang sama
(`web/` + `data/`), jadi tampilan, channel, dan pemutar HLS-nya identik dengan yang online.

- **Nama aplikasi:** NUSA TV
- **ID paket:** `id.devizcomp.nusatv`
- **Tema:** selalu gelap (`#0B0B0F`), ikon & splash dari logo Devizcomp
- **Izin:** Internet saja
- **Campuran http/https:** diizinkan (`allowMixedContent` + `usesCleartextTraffic`) supaya stream
  http biasa tetap bisa diputar
- **Hemat kuota:** pemutar mulai dari kualitas yang cocok, naik ke Full HD kalau jaringan kuat

## Dapatkan APK tanpa memasang Android Studio

Workflow `.github/workflows/android.yml` merakit APK otomatis di GitHub Actions setiap kali
folder ini / `web/` berubah, atau lewat tab **Actions > Bangun APK Android NUSA TV > Run workflow**.

1. Buka tab **Actions** repositori GitHub, pilih run terbaru yang hijau.
2. Unduh artifact **NUSA-TV-android** (isinya `NUSA-TV-android.apk`).
3. Salin ke HP, buka, izinkan "Install unknown apps" bila diminta.

APK ini bertanda *debug key* sehingga cocok untuk pemasangan langsung / uji coba. Untuk Play Store
diperlukan APK/AAB release yang ditandatangani kunci rilis sendiri.

## Membangun di komputer sendiri (opsional)

Butuh Node.js 20+, JDK 21, dan Android SDK (platform 35, build-tools 35).

```bash
cd apps/android
npm install
npm run sync                  # menyusun www/ dari ../../web + ../../data, lalu cap sync
cd android
./gradlew assembleDebug       # hasil: app/build/outputs/apk/debug/app-debug.apk
```

`npm run sync` menjalankan `scripts/siapkan-www.mjs` yang:

1. menyalin halaman HTML, `src/*.js|css`, dan `logo.svg` dari `web/`;
2. menyalin `data/` ke `www/data/`;
3. menulis `www/src/config.js` dengan `basisData: "."` (di Android halaman dan data satu folder).

Database channel diambil dari `../../data/channels/`; jalankan dulu `node tools/fetch-channels.mjs`
dari akar proyek kalau folder itu belum ada.

## Mengganti ikon / splash

Ikon dan splash sudah dibuat dari logo di `design/brand/png`. Kalau logo berubah, jalankan:

```bash
python apps/android/scripts/buat-ikon.py     # butuh Pillow
```

## Isi folder

| Path | Isi |
|---|---|
| `capacitor.config.json` | pengaturan Capacitor (appId, nama, webDir, izin campuran http) |
| `scripts/siapkan-www.mjs` | penyusun folder `www/` dari `web/` + `data/` |
| `scripts/buat-ikon.py` | pembuat ikon adaptif & splash dari logo Devizcomp |
| `android/` | proyek Android native hasil `cap add android` (Gradle, manifest, resource) |
| `www/` | hasil salinan web + data (dibuat otomatis, tidak ikut git) |

## Pintasan & perilaku

- Tombol **Back** HP mengikuti riwayat halaman di dalam aplikasi (Beranda > TV Langsung > kembali).
- Pengaturan, Daftar Saya, dan playlist tersimpan di penyimpanan lokal WebView aplikasi.
- Orientasi mengikuti perangkat (ponsel potret, tablet/Android TV lanskap).
