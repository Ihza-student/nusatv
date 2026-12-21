# Daftar lengkap data siaran dari GitHub IPTV (iptv-org)

Sumber: API publik iptv-org, `https://iptv-org.github.io/api/` (data dari repositori GitHub `iptv-org/iptv`, `iptv-org/database`, `iptv-org/epg`).
Isi di bawah dihitung dari pengambilan **21 Desember 2026**. Angka akan berubah sedikit setiap hari.

Alat pengambil lengkap: `tools/ambil-iptv-lengkap.mjs` (jalankan `node web/tools/ambil-iptv-lengkap.mjs` dari folder proyek).
Formatnya sama dengan database yang sekarang dibaca aplikasi. Kolom baru hanya ditambahkan, tidak ada kolom lama yang diubah.

## Ringkasan

| | Jumlah |
|---|---|
| Channel terdaftar di iptv-org | 32.298 |
| Channel tutup / diganti channel lain (dilewati) | 1.624 |
| Channel diblokir iptv-org (dewasa / permintaan pemilik hak, dilewati) | 681 |
| Channel tanpa alamat siaran (dilewati, tidak bisa ditonton) | 19.485 |
| **Channel siap putar yang diambil** | **10.508 dari 182 negara** |
| **Channel Indonesia siap putar** | **130** (dari 397 channel Indonesia yang terdaftar) |
| Alamat siaran (stream) | 19.042 (3.553 masih `http`, 354 butuh referrer, 978 butuh user-agent khusus) |
| Channel yang punya jadwal acara (EPG) | 4.066 (Indonesia 47) |
| Ukuran hasil | ±11 MB, 187 file |

## 13 kumpulan data dan keputusannya

Keterangan status: **Sudah** = sudah diambil oleh skrip lama. **Baru** = ditambahkan oleh alat lengkap. **Tidak** = sengaja tidak diambil.

| # | Kumpulan data | Isi | Jumlah | Status | Dipakai untuk |
|---|---|---|---|---|---|
| 1 | `channels.json` | identitas channel | 32.298 | Sudah + Baru | nama, negara, kategori, situs, dewasa/tidak; **baru:** nama lain, jaringan, pemilik, tanggal mulai siaran |
| 2 | `streams.json` | alamat siaran m3u8 | 19.042 | Sudah + Baru | daftar `sumber` (urutan pindah otomatis); **baru:** feed, label "Geo-blocked" & "Not 24/7", urutan lebih pintar |
| 3 | `feeds.json` | versi siaran per channel (HD/SD/daerah) | 46.005 | **Baru** | **bahasa** (sebelumnya selalu kosong karena iptv-org memindahkan bahasa ke sini), wilayah siaran, zona waktu, format gambar |
| 4 | `logos.json` | logo channel | 36.116 | Sudah + Baru | logo; **baru:** dipilih yang masih dipakai dan paling mendekati persegi 1:1, ukuran logo dicatat |
| 5 | `guides.json` | alamat jadwal acara (EPG) | 180.621 | **Baru** | `data/epg/panduan.json`: maksimal 3 situs jadwal per channel, siap untuk langkah EPG |
| 6 | `categories.json` | kategori | 31 | **Baru** | `data/channels/kategori.json` dengan nama Indonesia (Berita, Olahraga, Anak, …) |
| 7 | `languages.json` | nama bahasa | 7.893 | **Baru** (yang dipakai saja) | `data/channels/bahasa.json` |
| 8 | `countries.json` | negara | 250 | Sudah | nama negara di indeks |
| 9 | `blocklist.json` | channel yang harus disembunyikan | 726 baris | **Baru** | channel di daftar ini **tidak** dimasukkan ke database |
| 10 | `subdivisions.json` | provinsi/negara bagian | 4.997 | Tidak (belum) | bisa untuk saring "TVRI daerah per provinsi" nanti |
| 11 | `regions.json` | kawasan (Asia, Eropa, …) | 42 | Tidak (belum) | bisa untuk saring per kawasan nanti |
| 12 | `timezones.json` | zona waktu | 416 | Tidak | zona waktu sudah ikut dari feed |
| 13 | `cities.json` | kota | 57.295 | Tidak | tidak dibutuhkan, berat (5,6 MB) |

## Kolom per channel (file `by-country/KODE.json`)

Kolom lama (wajib, tetap sama): `id`, `nama`, `negara`, `negaraNama`, `kategori`, `bahasa`, `nsfw`, `logo`, `situs`, `sumber[]`.

Isi `sumber[]`: `url`, `kualitas`, `referrer`, `userAgent`, **baru:** `feed`, `label`.

Kolom baru: `namaLain`, `jaringan`, `pemilik`, `diluncurkan`, `wilayahSiaran`, `zonaWaktu`, `formatSiaran`, `logoUkuran`, `kualitasMaks`, `adaEpg`.

## Urutan sumber (supaya lebih jarang gagal)

Alamat siaran tiap channel diurutkan supaya yang paling mungkin jalan di browser dicoba lebih dulu:

1. `https` lebih dulu (`http` diblokir di GitHub Pages).
2. Yang tidak butuh referrer/user-agent khusus (browser tidak bisa mengirimnya).
3. Siaran utama / se-nasional sebelum siaran daerah (contoh: TVRI Nasional dulu, baru TVRI Aceh, Bali, …).
4. Yang tidak diblokir wilayah.
5. Yang siaran 24 jam.

## Yang sengaja tidak diambil

- Channel berbayar atau dari aplikasi lain: tidak ada di iptv-org dan tidak boleh ditambahkan tanpa izin penyedia.
- Alamat `rtmp`, `rtsp`, `udp`: tidak bisa diputar di browser maupun Smart TV web.
- Isi jadwal acara (judul acara per jam): `guides.json` hanya berisi **alamat** situs jadwal. Isinya diambil dengan alat `iptv-org/epg` di GitHub Action, sebagai langkah terpisah (Indonesia: 47 channel punya jadwal).

## Cara memakai

1. Coba dulu ke folder lain: `node web/tools/ambil-iptv-lengkap.mjs --keluar D:\coba-data`
2. Kalau hasilnya sudah sesuai, jalankan tanpa `--keluar` supaya menimpa `data/`.
3. Untuk pembaruan harian otomatis, ganti perintah di GitHub Action `.github/workflows/pages.yml` dari `node tools/fetch-channels.mjs` menjadi `node web/tools/ambil-iptv-lengkap.mjs`.
