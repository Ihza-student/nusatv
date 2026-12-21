# NUSA TV - Devizcomp TV Channel

Aplikasi IPTV siaran langsung, channel lokal Indonesia dan internasional.
Antarmuka seluruhnya bahasa Indonesia, gelap, dan dirancang supaya tidak membingungkan orang tua.

Empat target: **Smart TV**, **Android**, **PC Desktop**, dan **Web**.

## Alamat online (sementara, GitHub Pages)

| Tujuan | Alamat |
|---|---|
| Web (Beranda) | https://ihza-student.github.io/nusatv/ |
| Web TV Langsung | https://ihza-student.github.io/nusatv/web/tv-langsung.html |
| Smart TV | https://ihza-student.github.io/nusatv/apps/smart-tv/ |
| Database channel | https://ihza-student.github.io/nusatv/data/channels/index.json |
| Unduh APK Android (uji coba) | https://github.com/Ihza-student/nusatv/releases/latest |

APK Android hasil rakitan GitHub Actions juga tersimpan di komputer ini:
`rilis/NUSA-TV-android.apk` (5,3 MB, ditandatangani debug key, bisa langsung dipasang).

## Jalan cepat di komputer

```bash
# 1. tarik database channel (10.000+ channel, gratis, sumber publik iptv-org)
node tools/fetch-channels.mjs

# 2. web: layanan lokal + tangkapan layar untuk pemeriksaan
cd web
python -I main.py              # buka NUSA TV di jendela peramban tersendiri
python -I main.py --screenshot hasil.png
python -I main.py --page tv-langsung.html --screenshot hasil.png

# 3. aplikasi PC Desktop (jendela sendiri, Edge/Chrome mode aplikasi)
python apps/desktop/nusatv_desktop.py
python apps/desktop/nusatv_desktop.py --check
python apps/desktop/nusatv_desktop.py --smoke

# 4. relay (opsional) untuk uji lokal
node tools/proxy/server.mjs    # http://127.0.0.1:8787/?u=<alamat-m3u8>
```

## Isi folder

| Folder | Isi |
|---|---|
| `web/` | aplikasi web - ini yang online di GitHub Pages (Beranda, TV Langsung, Channel, Akun, Masuk, 404) |
| `apps/smart-tv/` | aplikasi Smart TV - **siap**, 15 layar mengikuti desain Stitch |
| `apps/desktop/` | aplikasi PC Desktop - launcher jendela sendiri (`nusatv_desktop.py`, `NUSA TV.bat`) |
| `apps/android/` | proyek Android (Capacitor) + alur build APK di GitHub Actions |
| `packages/ui` / `packages/player` / `packages/core` | kode bersama empat aplikasi |
| `data/channels/` | database channel, dibuat ulang otomatis tiap hari |
| `design/` | arsip Google Stitch: 30 layar + design system + logo |
| `docs/ARSITEKTUR.md` | penjelasan lengkap: data, proxy, hemat kuota, catatan legal |
| `tools/fetch-channels.mjs` | pengambil database channel dari iptv-org |
| `tools/proxy/` | relay hemat kuota (Cloudflare Worker + server lokal) |
| `.claude/skills/antislop-ui` | skill AntiSlopUI, dipakai saat membuat atau memperbaiki UI |

Buka `design/index.html` untuk melihat 30 layar desain yang sudah jadi.

## Database channel

Sumber: [iptv-org](https://github.com/iptv-org/iptv) - daftar siaran publik / free-to-air.
Hasil terakhir: **10.489 channel dari 182 negara**, **130 channel Indonesia**.

Tiap channel punya beberapa alamat sumber. Pemutar mencoba berurutan, jadi kalau satu mati
otomatis pindah ke berikutnya tanpa pengguna perlu melakukan apa-apa.

## Hemat kuota, tetap bisa Full HD

- Pemutar mulai dari kualitas yang cocok dengan jaringan, naik sendiri ke Full HD kalau kuat,
  dan memakai buffer pendek 20 detik (`web/src/pemutar.js`).
- Relay `tools/proxy/worker.js` menulis ulang playlist HLS supaya semua segmen lewat satu pintu,
  menembus CORS / campuran http-https, dan meng-cache segmen 5 menit (hemat bandwidth server sumber).
- Relay **belum diterbitkan** ke Cloudflare. Setelah diterbitkan, isi `proxy` di `web/src/config.js`
  (dan `window.NUSATV_CONFIG` di aplikasi lain) dengan alamat Worker.

## Online (GitHub Actions)

- `.github/workflows/pages.yml` - tiap hari 03:00 WIB dan tiap push ke `main`: menyegarkan database
  channel, menyalin `web/` ke akar situs dan `apps/smart-tv/` ke `/apps/smart-tv/`, lalu menerbitkan
  ke GitHub Pages.
- `.github/workflows/android.yml` - membangun APK Android (debug) dan menyimpannya sebagai artifact.

## Yang belum dikerjakan

- **Android**: APK debug sudah jadi dan bisa dipasang. Untuk Play Store masih perlu APK/AAB release
  yang ditandatangani kunci rilis sendiri.
- **Relay online**: kode siap (`tools/proxy/worker.js`, sudah diuji lokal: segmen kedua kena cache HIT),
  tinggal `wrangler deploy` dengan akun Cloudflare lalu isi `proxy` di `web/src/config.js`.
- **Kunci API model AI** (Runcomputer) sedang kehabisan kuota (402 `insufficient_quota`). Craft Anything
  sudah diarahkan ke DeepSeek V4.1 Flash Uncensored (builder) dan Qwen4 35B Uncensored; keduanya
  sudah teruji menjawab dan memanggil tool. Setelah kuota diisi ulang, pembangunan UI lanjutan
  bisa dilanjutkan lewat Craft Anything (tutup lalu buka lagi aplikasinya agar konfigurasi baru terbaca).
- Channel dari aplikasi lain tidak diambil. Alasannya ada di `docs/ARSITEKTUR.md` bagian 6.
