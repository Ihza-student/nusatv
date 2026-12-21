# NUSA TV untuk PC Desktop

Aplikasi jendela sendiri untuk Windows: tanpa bilah alamat, tanpa tab, langsung menampilkan
NUSA TV dengan database channel yang sama seperti Web dan Smart TV.

## Cara membuka

1. Pastikan **Python 3** dan **Microsoft Edge** (sudah ada di Windows 10/11) atau Google Chrome terpasang.
2. Klik dua kali **`NUSA TV.bat`** di folder ini.
   Atau dari terminal:

   ```bash
   python apps/desktop/nusatv_desktop.py
   ```

3. Untuk membuka langsung layar penuh: `python apps/desktop/nusatv_desktop.py --fullscreen`
   (di dalam aplikasi, tekan **F11** untuk keluar/masuk layar penuh, **F5** untuk muat ulang).

Database channel diambil dari folder `data/` di akar proyek. Kalau folder `data/channels/`
belum ada, jalankan dulu `node tools/fetch-channels.mjs`.

## Pemeriksaan cepat

```bash
python apps/desktop/nusatv_desktop.py --check   # berkas inti lengkap dan server lokal jalan
python apps/desktop/nusatv_desktop.py --smoke   # muat halaman tanpa jendela, simpan tangkapan layar
```

## Cara kerjanya

```
NUSA TV.bat  ->  pythonw nusatv_desktop.py
                   |- server lokal 127.0.0.1:<port acak>  (folder web/ + data/)
                   |- Edge/Chrome mode aplikasi: --app=http://127.0.0.1:<port>/web/index.html
                   |    profil tersendiri di %LOCALAPPDATA%\NUSA TV\profil
                   '- saat jendela ditutup, server ikut berhenti
```

- Jendela dibuka **maksimalkan** supaya pas dengan skala tampilan Windows 100%, 125%, maupun 150%.
- Profil tersendiri membuat pengaturan, Daftar Saya, dan playlist tersimpan di folder aplikasi,
  terpisah dari browser sehari-hari, dan tidak hilang saat aplikasi ditutup.
- Edge/Chrome mode aplikasi tidak menampilkan bilah alamat atau tab sehingga terasa seperti aplikasi
  desktop biasa. Tekan **F11** untuk layar penuh.
- Kalau ingin memakai peramban lain: `set NUSATV_BROWSER=C:\path\ke\chrome.exe`.

## Menjadikan satu berkas .exe (opsional)

```bash
python -m pip install pyinstaller
pyinstaller --noconfirm --onefile --windowed --name "NUSA TV" ^
  --add-data "web;web" --add-data "data;data" apps/desktop/nusatv_desktop.py
```

Hasilnya ada di `dist/NUSA TV.exe` (database ikut tertanam di dalamnya; jalankan ulang
`node tools/fetch-channels.mjs` lalu bangun ulang kalau ingin memperbarui daftar channel).
Jalankan perintah di atas dari akar proyek `TV/`.
