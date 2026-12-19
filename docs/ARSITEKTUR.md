# NUSA TV — Arsitektur produksi

## 1. Empat aplikasi, satu sumber data

```mermaid
flowchart LR
  A[iptv-org<br/>daftar publik] -->|GitHub Action harian| B[(data/channels<br/>JSON)]
  B --> C[GitHub Pages<br/>database + web]
  C --> D[Web]
  C --> E[Smart TV]
  C --> F[Android]
  C --> G[PC Desktop]
  H[packages/ui<br/>token + komponen] --> D & E & F & G
  I[packages/player<br/>HLS + failover] --> D & E & F & G
```

Satu database, empat tampilan. Kalau daftar channel berubah, keempat aplikasi ikut berubah
tanpa perlu rilis ulang.

## 2. Folder

| Folder | Isi |
|---|---|
| `apps/smart-tv` | Aplikasi Android TV (10-foot UI, navigasi remote) |
| `apps/android` | Aplikasi HP Android |
| `apps/desktop` | Klien PC (Windows/macOS) |
| `web/` | Aplikasi web — inilah yang dipublikasikan ke GitHub Pages |
| `packages/ui` | Token warna/tipografi + komponen bersama, diambil dari design system Stitch |
| `packages/player` | Inti pemutar: HLS, urutan failover, pemilihan kualitas |
| `packages/core` | Model channel, pencarian, favorit, teks bahasa Indonesia |
| `data/channels` | Database channel (dibuat ulang otomatis, tidak disimpan di git) |
| `design/` | Arsip desain Google Stitch: 30 layar + design system + brand |
| `tools/` | Skrip, termasuk `fetch-channels.mjs` |
| `.claude/skills/antislop-ui` | Skill AntiSlopUI supaya UI tidak terlihat hasil generate |

## 3. Database channel

Sumber: **iptv-org** (daftar publik / free-to-air, dipelihara terbuka).
Hasil terakhir: **10.489 channel siap putar dari 182 negara, 130 di antaranya Indonesia.**

Bentuk data:

```
data/channels/index.json              daftar negara + jumlah channel
data/channels/by-country/ID.json      channel Indonesia lengkap dengan sumber stream
data/channels/by-country/<KODE>.json  182 negara lainnya
data/channels/indonesia-ringkas.json  versi ringan untuk layar Home
```

Tiap channel menyimpan **beberapa sumber** yang dipakai berurutan sebagai failover,
jadi kalau satu mati, pemutar langsung pindah ke berikutnya.

## 4. Hemat kuota tapi tetap HD

Tiga lapis, dari yang paling murah:

1. **ABR adaptif.** Pemutar mulai dari kualitas rendah lalu naik sendiri kalau jaringan kuat
   (`startLevel: -1`, `capLevelToPlayerSize: true`). Gambar di layar kecil tidak dipaksa 1080p.
2. **Buffer pendek.** `maxBufferLength: 20` detik — kalau pengguna ganti channel, kuota yang
   sudah terunduh tidak banyak terbuang.
3. **Relay/proxy.** Satu endpoint perantara yang meneruskan HLS. Gunanya: menembus CORS,
   menyembunyikan IP pengguna, dan meng-cache segmen yang sama untuk banyak penonton
   sehingga trafik ke sumber turun drastis.

Proxy belum diaktifkan. Begitu relay siap, cukup tambahkan `web/src/config.js`:

```js
window.NUSATV_CONFIG = { proxy: "https://relay.contoh.id/hls?u=", kualitasAwal: "auto" };
```

Pilihan relay yang masuk akal: Cloudflare Worker (gratis sampai 100k permintaan/hari) atau
VPS kecil dengan nginx `proxy_cache`. **Catatan jujur:** proxy menghemat kuota *sumber*, bukan
kuota penonton — yang menghemat kuota penonton adalah ABR dan buffer pendek di atas.

## 5. Bahasa

Seluruh teks antarmuka wajib bahasa Indonesia. Teks disimpan terpusat di `packages/core`
supaya tidak ada kalimat Inggris yang tercecer di aplikasi.

## 6. Catatan legal — penting

Database saat ini **hanya memakai daftar publik iptv-org**.

Permintaan "ambil channel dan port koneksi dari aplikasi BitTV" tidak dikerjakan: mengambil
endpoint dan kredensial dari aplikasi IPTV lain berarti memakai layanan berlangganan orang
tanpa izin, dan menyiarkan ulang channel berlisensi tanpa hak. Risikonya pada pemilik aplikasi,
bukan pada penyedianya.

Jalur yang aman untuk isi yang sama:
- langganan resmi atas nama sendiri, lalu pakai **M3U / Xtream Codes** yang diberikan penyedia
  (tinggal dimasukkan sebagai sumber tambahan di `data/`);
- kerja sama langsung dengan stasiun TV lokal yang menyediakan stream resmi;
- channel free-to-air yang memang boleh disiarkan ulang (yang sekarang sudah terpasang).
