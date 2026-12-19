# NUSA TV — Devizcomp TV Channel

Aplikasi IPTV siaran langsung, channel lokal Indonesia dan internasional.
Antarmuka seluruhnya bahasa Indonesia, gelap, dan dirancang supaya tidak membingungkan orang tua.

Empat target: **Smart TV**, **Android**, **PC Desktop**, dan **Web**.

## Jalan cepat

```bash
# 1. tarik database channel (10.000+ channel, gratis, sumber publik)
node tools/fetch-channels.mjs

# 2. jalankan web-nya di komputer sendiri
npx serve web          # lalu buka alamat yang muncul
```

Web membaca `data/channels/` langsung, jadi langkah 1 harus jalan dulu.

## Isi folder

| Folder | Isi |
|---|---|
| `apps/smart-tv` · `apps/android` · `apps/desktop` | tiga aplikasi, masih kosong, siap diisi |
| `web/` | aplikasi web — ini yang online di GitHub Pages |
| `packages/ui` · `packages/player` · `packages/core` | kode bersama empat aplikasi |
| `data/channels/` | database channel, dibuat ulang otomatis tiap hari |
| `design/` | arsip Google Stitch: 30 layar + design system + logo |
| `docs/ARSITEKTUR.md` | penjelasan lengkap: data, proxy, hemat kuota, catatan legal |
| `tools/` | skrip bantu |
| `.claude/skills/antislop-ui` | skill AntiSlopUI, dipakai saat membuat atau memperbaiki UI |

Buka `design/index.html` untuk melihat 30 layar desain yang sudah jadi.

## Database channel

Sumber: [iptv-org](https://github.com/iptv-org/iptv) — daftar siaran publik / free-to-air.
Hasil terakhir: **10.489 channel dari 182 negara**, **130 channel Indonesia**.

Tiap channel punya beberapa alamat sumber. Pemutar mencoba berurutan, jadi kalau satu mati
otomatis pindah ke berikutnya tanpa pengguna perlu melakukan apa-apa.

## Online

GitHub Action `.github/workflows/pages.yml` menyegarkan database tiap hari jam 03:00 WIB
lalu menerbitkan `web/` + `data/` ke GitHub Pages. Domain sementara memakai alamat
`github.io`; domain sendiri tinggal diarahkan lewat berkas `CNAME` nanti.

## Yang belum dikerjakan

- Tiga aplikasi (Smart TV, Android, Desktop) masih folder kosong — desainnya sudah ada di `design/`.
- Relay/proxy belum dipasang. Cara memasangnya ada di `docs/ARSITEKTUR.md` bagian 4.
- Channel dari aplikasi lain tidak diambil. Alasannya ada di `docs/ARSITEKTUR.md` bagian 6.
