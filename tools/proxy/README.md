# Relay NUSA TV (hemat kuota sumber)

Relay ini adalah satu pintu di depan semua playlist dan segmen video.

```
Browser / TV / HP            Relay (Cloudflare Worker)              Server sumber
   │  ?u=<alamat .m3u8>  ──▶  ambil playlist, tulis ulang  ──▶  m3u8 asli
   │  ◀── m3u8 (semua alamat sudah lewat relay)
   │  ?u=<segmen .ts>    ──▶  cache 5 menit (SEGMENT_TTL)  ──▶  segmen asli
   │  ◀── segmen (HIT = tidak menyentuh sumber lagi)
```

**Manfaat**

- **Menembus CORS dan campuran http/https.** Halaman GitHub Pages memakai https; relay ini juga https, jadi stream http biasa ikut bisa diputar.
- **Menghemat bandwidth server sumber.** Segmen yang sama disimpan di cache; penonton kedua dan seterusnya dilayani dari cache.
- **Meneruskan header Range** supaya fitur mundur ke belakang (catch-up) tetap jalan.

**Catatan jujur:** relay menghemat kuota *server sumber*, bukan kuota internet penonton. Kuota penonton dihemat oleh pemutar: mulai dari kualitas yang cocok, naik sendiri ke Full HD kalau jaringan kuat, dan buffer pendek 20 detik. Tidak ada cara memaksa Full HD sambil memakai data lebih sedikit dari ukuran videonya.

## 1. Coba dulu di komputer sendiri

```bash
node tools/proxy/server.mjs
# lalu buka alamat ini (ganti <alamat-m3u8> dengan stream asli, di-encode):
# http://127.0.0.1:8787/?u=https%3A%2F%2Fcontoh.tv%2Flive%2Findex.m3u8
```

Kalau playlist yang muncul berisi alamat `http://127.0.0.1:8787/?u=...` dan video tetap berjalan, relay sudah benar.

## 2. Terbitkan ke Cloudflare Workers (gratis)

```bash
npm install -g wrangler
wrangler login
cd tools/proxy
wrangler deploy
```

Wrangler akan memberi alamat seperti `https://nusatv-relay.<subdomain>.workers.dev`.

## 3. Sambungkan ke aplikasi

- **Web** — `web/src/config.js`:

  ```js
  proxy: "https://nusatv-relay.<subdomain>.workers.dev/?u=",
  ```

- **Smart TV / Desktop / Android** — di `index.html` masing-masing:

  ```html
  <script>
    window.NUSATV_CONFIG = Object.assign(
      { basisData: "../..", proxy: "https://nusatv-relay.<subdomain>.workers.dev/?u=", kualitasAwal: "auto" },
      window.NUSATV_CONFIG
    );
  </script>
  ```

- Setelah mengubah, terbitkan ulang (push ke `main` atau `wrangler deploy` untuk relay-nya).

## Pengaturan di `wrangler.toml`

| Variabel | Arti |
|---|---|
| `SEGMENT_TTL` | Umur cache segmen dalam detik (bawaan 300 = 5 menit). |
| `ALLOW_HOSTS` | Daftar host yang boleh dihubungi, dipisah koma. Kosong = semua host http/https. Isi kalau relay dipakai publik supaya tidak disalahgunakan orang lain. |
| `REFERER` | Header Referer untuk sumber yang mensyaratkannya. |

## Batas paket gratis Cloudflare

- 100.000 permintaan per hari. Satu penonton menghasilkan kira-kira satu permintaan per segmen (2-6 detik sekali), jadi untuk banyak penonton sekaligus paket berbayar mungkin diperlukan.
- Cache disimpan per lokasi jaringan Cloudflare, bukan satu tempat global.
- Playlist live tidak di-cache (isinya berubah terus); yang di-cache hanya segmen video dan kunci.

## Batas relay ini

- Tidak membuka stream berbayar, berenkripsi, atau geo-block. Itu urusan akun dan hak siar, bukan relay.
- Hanya GET/HEAD/OPTIONS. Tidak meneruskan cookie atau login.
- Untuk playlist Xtream Codes (`get.php?type=m3u_plus`), relay menulis ulang alamat di dalamnya; kalau server memakai alamat relatif, hasilnya tetap benar karena dihitung dari alamat playlist asli.
