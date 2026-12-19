/**
 * NUSA TV - pengambil database channel
 *
 * Sumber: iptv-org (public domain, https://github.com/iptv-org/iptv)
 * Hanya memakai playlist publik / free-to-air. Jangan tambahkan endpoint
 * milik layanan berbayar tanpa izin tertulis dari penyedianya.
 *
 * Jalankan:  node tools/fetch-channels.mjs
 * Hasil:     data/channels/*.json
 */

import { writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = resolve(ROOT, "data/channels");
const API = "https://iptv-org.github.io/api";

const UTAMA = "ID"; // Indonesia lebih dulu

async function ambil(nama) {
  const res = await fetch(`${API}/${nama}.json`);
  if (!res.ok) throw new Error(`Gagal ambil ${nama}: HTTP ${res.status}`);
  return res.json();
}

function bersihkanNama(s) {
  return String(s || "").trim();
}

const main = async () => {
  console.log("Mengambil data iptv-org ...");
  const [channels, streams, countries, logos] = await Promise.all([
    ambil("channels"),
    ambil("streams"),
    ambil("countries"),
    ambil("logos").catch(() => []),
  ]);

  const logoOf = new Map();
  for (const l of logos) if (!logoOf.has(l.channel)) logoOf.set(l.channel, l.url);

  // streams dikelompokkan per channel, dipakai sebagai urutan failover
  const streamOf = new Map();
  for (const s of streams) {
    if (!s.channel || !s.url) continue;
    if (!streamOf.has(s.channel)) streamOf.set(s.channel, []);
    streamOf.get(s.channel).push({
      url: s.url,
      kualitas: s.quality || null,
      referrer: s.referrer || null,
      userAgent: s.user_agent || null,
    });
  }

  const negaraNama = new Map(countries.map((c) => [c.code, c.name]));

  const perNegara = new Map();
  let totalSiap = 0;

  for (const c of channels) {
    if (c.closed || c.replaced_by) continue;
    const sumber = streamOf.get(c.id);
    if (!sumber || sumber.length === 0) continue; // tanpa stream = tidak berguna

    const kode = c.country || "XX";
    const item = {
      id: c.id,
      nama: bersihkanNama(c.name),
      negara: kode,
      negaraNama: negaraNama.get(kode) || kode,
      kategori: c.categories || [],
      bahasa: c.languages || [],
      nsfw: !!c.is_nsfw,
      logo: logoOf.get(c.id) || null,
      situs: c.website || null,
      sumber, // urutan failover
    };
    if (!perNegara.has(kode)) perNegara.set(kode, []);
    perNegara.get(kode).push(item);
    totalSiap++;
  }

  await mkdir(`${OUT}/by-country`, { recursive: true });

  const indeks = [];
  for (const [kode, daftar] of perNegara) {
    daftar.sort((a, b) => a.nama.localeCompare(b.nama));
    await writeFile(
      `${OUT}/by-country/${kode}.json`,
      JSON.stringify({ negara: kode, negaraNama: negaraNama.get(kode) || kode, jumlah: daftar.length, channel: daftar }, null, 1),
    );
    indeks.push({ negara: kode, nama: negaraNama.get(kode) || kode, jumlah: daftar.length, file: `by-country/${kode}.json` });
  }
  indeks.sort((a, b) => (a.negara === UTAMA ? -1 : b.negara === UTAMA ? 1 : b.jumlah - a.jumlah));

  await writeFile(
    `${OUT}/index.json`,
    JSON.stringify(
      {
        sumberData: "iptv-org",
        lisensi: "Daftar publik / free-to-air. Bukan layanan berbayar.",
        diperbarui: new Date().toISOString(),
        totalChannel: totalSiap,
        totalNegara: indeks.length,
        negara: indeks,
      },
      null,
      1,
    ),
  );

  // Ringkasan ringan untuk layar Home (tanpa daftar stream, biar cepat dimuat)
  const ringkas = [...(perNegara.get(UTAMA) || [])].map(({ sumber, ...sisa }) => ({ ...sisa, jumlahSumber: sumber.length }));
  await writeFile(`${OUT}/indonesia-ringkas.json`, JSON.stringify({ jumlah: ringkas.length, channel: ringkas }, null, 1));

  console.log(`Selesai. ${totalSiap} channel siap putar dari ${indeks.length} negara.`);
  console.log(`Indonesia: ${(perNegara.get(UTAMA) || []).length} channel.`);
};

main().catch((e) => {
  console.error("Gagal:", e.message);
  process.exit(1);
});
