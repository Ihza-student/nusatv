/**
 * Devizcomp - pengambil database channel
 *
 * Sumber: konfigurasi aplikasi DopamineTV (https://dopaminetv.nuclear.xx.kg/channels.json).
 * Daftar channel + kategori diambil apa adanya dari konfigurasi aplikasi tersebut,
 * lalu diubah ke format database Devizcomp (data/channels/*.json).
 *
 * Jalankan:  node tools/fetch-channels.mjs
 * Hasil:     data/channels/*.json
 */

import { writeFile, mkdir, readdir, rm } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = resolve(ROOT, "data/channels");
const SUMBER = process.env.DOPAMINE_URL || "https://dopaminetv.nuclear.xx.kg/channels.json";

const NEGARA = "ID";
const NEGARA_NAMA = "Indonesia";

// Kategori tampilan aplikasi DopamineTV -> kode kategori database Devizcomp.
const KATEGORI_GROUP = {
  NASIONAL: ["general"],
  SPORTS: ["sports"],
  "SPORT+": ["sports"],
  BLOCKBUSTER: ["movies"],
  KIDS: ["kids"],
  KNOWLEDGE: ["documentary"],
  NEWS: ["news"],
  RELIGION: ["religious"],
  EVENT: ["sports"],
  "⭐ Favorites": ["general"],
  test: ["undefined"],
};

function kategoriUntuk(group) {
  return KATEGORI_GROUP[group] || ["undefined"];
}

function angkaKualitas(q) {
  const m = /(\d{3,4})\s*p/i.exec(String(q || ""));
  return m ? Number(m[1]) : 0;
}

function rapikanId(s) {
  return String(s || "ch").trim().replace(/[^A-Za-z0-9._-]+/g, "-");
}

function sumberChannel(c) {
  const daftar = Array.isArray(c.sources) && c.sources.length
    ? c.sources
    : (c.url ? [{ url: c.url, headers: c.headers || {}, resolutionLabel: null }] : []);
  const hasil = [];
  for (const s of daftar) {
    if (!s || !s.url) continue;
    const h = s.headers || {};
    const item = {
      url: s.url,
      kualitas: (() => { const m = /(\d{3,4})\s*p/i.exec(String(s.resolutionLabel || "")); return m ? `${m[1]}p` : null; })(),
      referrer: h.referer || null,
      userAgent: h["user-agent"] || null,
    };
    if (h.origin) item.origin = h.origin;
    if (s.manifestType) item.manifestType = s.manifestType;
    if (s.drmConfig) item.drm = true;
    hasil.push(item);
  }
  // Utamakan HLS (bisa diputar browser); DASH/MPD ditaruh paling belakang.
  const jenis = (s) => {
    const t = String(s.manifestType || "").toLowerCase();
    if (t === "hls" || /\.m3u8(\?|$)/i.test(s.url)) return 0;
    if (t === "mpd" || /\.mpd(\?|$)/i.test(s.url)) return 2;
    return 1;
  };
  return hasil.map((s, i) => ({ s, i })).sort((a, b) => jenis(a.s) - jenis(b.s) || a.i - b.i).map((x) => x.s);
}

const main = async () => {
  console.log(`Mengambil konfigurasi DopamineTV: ${SUMBER}`);
  const res = await fetch(SUMBER, { headers: { "user-agent": "Mozilla/5.0 (compatible; DevizcompBot/1.0)" } });
  if (!res.ok) throw new Error(`Gagal ambil konfigurasi DopamineTV: HTTP ${res.status}`);
  const mentah = await res.json();
  const daftarMentah = Array.isArray(mentah.channels) ? mentah.channels : [];
  if (!daftarMentah.length) throw new Error("Konfigurasi DopamineTV tidak berisi channel.");

  const terpakai = new Map();
  const channel = [];
  for (const c of daftarMentah) {
    const tvg = String(c.tvgId || c.id || "ch").trim();
    const dasar = "dopa-" + rapikanId(tvg);
    const ke = (terpakai.get(dasar) || 0) + 1;
    terpakai.set(dasar, ke);
    const id = ke === 1 ? dasar : `${dasar}-${ke}`;
    const headers = c.headers || {};
    channel.push({
      id,
      nama: String(c.name || tvg || "Tanpa nama").trim(),
      negara: NEGARA,
      negaraNama: NEGARA_NAMA,
      kategori: kategoriUntuk(String(c.groupTitle || "")),
      bahasa: ["ind"],
      nsfw: false,
      logo: c.logoUrl || null,
      situs: headers.referer || headers.origin || null,
      sumber: sumberChannel(c),
    });
  }

  const sekarang = new Date().toISOString();
  const jumlah = channel.length;

  // Bersihkan data lama (kalau dijalankan di folder yang masih berisi data iptv-org).
  await mkdir(`${OUT}/by-country`, { recursive: true });
  for (const f of await readdir(`${OUT}/by-country`)) {
    if (f.toUpperCase() !== "ID.JSON") await rm(`${OUT}/by-country/${f}`, { force: true });
  }
  await rm(`${OUT}/kategori`, { recursive: true, force: true });

  // 1) Channel per negara (hanya Indonesia).
  await writeFile(
    `${OUT}/by-country/ID.json`,
    JSON.stringify({ negara: NEGARA, negaraNama: NEGARA_NAMA, jumlah, channel }, null, 1),
  );

  // 2) Indeks negara.
  await writeFile(
    `${OUT}/index.json`,
    JSON.stringify(
      {
        sumberData: "DopamineTV (dopaminetv.nuclear.xx.kg/channels.json)",
        lisensi: "Daftar channel aplikasi DopamineTV. Bukan layanan berbayar.",
        diperbarui: sekarang,
        totalChannel: jumlah,
        totalNegara: 1,
        negara: [{ negara: NEGARA, nama: NEGARA_NAMA, jumlah, file: "by-country/ID.json" }],
      },
      null,
      1,
    ),
  );

  // 3) Ringkasan semua channel (kolom terkompresi) untuk beranda, direktori, kategori, pencarian.
  const kolom = ["id", "nama", "negara", "negaraNama", "kategori", "nsfw", "logo", "jumlahSumber", "kualitasMaks", "_no"];
  const baris = channel.map((c, i) => [
    c.id,
    c.nama,
    c.negara,
    c.negaraNama,
    c.kategori,
    c.nsfw,
    c.logo,
    c.sumber.length,
    Math.max(0, ...c.sumber.map((s) => angkaKualitas(s.kualitas))),
    i + 1,
  ]);
  await writeFile(
    `${OUT}/semua-ringkas.json`,
    JSON.stringify({ jumlah, diperbarui: sekarang, kolom, channel: baris }),
  );

  // 4) Ringkasan objek penuh untuk layar Home.
  const ringkas = channel.map((c, i) => ({
    ...c,
    jumlahSumber: c.sumber.length,
    kualitasMaks: Math.max(0, ...c.sumber.map((s) => angkaKualitas(s.kualitas))),
    _no: i + 1,
  }));
  await writeFile(`${OUT}/indonesia-ringkas.json`, JSON.stringify({ jumlah, channel: ringkas }));

  // 5) Koleksi olahraga (modul web/src/data-olahraga.js) dari channel berkategori sports.
  const olahraga = channel.filter((c) => c.kategori.includes("sports"));
  const modulOlahraga = {
    sumberData: "DopamineTV (dopaminetv.nuclear.xx.kg/channels.json)",
    diperbarui: sekarang,
    catatan: "Koleksi channel olahraga dari konfigurasi DopamineTV.",
    jumlah: olahraga.length,
    kelompok: [{ id: "indonesia", nama: "Olahraga Indonesia", jumlah: olahraga.length }],
    channel: olahraga.map((c, i) => ({ ...c, kelompok: ["indonesia"], _no: i + 1, _olahraga: true })),
  };
  await writeFile(
    resolve(ROOT, "web/src/data-olahraga.js"),
    "// Dibuat otomatis oleh tools/fetch-channels.mjs dari konfigurasi DopamineTV - jangan diubah manual.\n" +
      "export default " + JSON.stringify(modulOlahraga) + ";\n",
  );

  const perKategori = {};
  for (const c of channel) for (const k of c.kategori) perKategori[k] = (perKategori[k] || 0) + 1;
  console.log(`Selesai. ${jumlah} channel dari konfigurasi DopamineTV.`);
  console.log(`Kategori: ${JSON.stringify(perKategori)} | Olahraga: ${olahraga.length}`);
};

main().catch((e) => {
  console.error("Gagal:", e.message);
  process.exit(1);
});
