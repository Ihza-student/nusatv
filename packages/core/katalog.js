// Akses database channel (data/channels/*.json) untuk semua platform.

import { alamatData } from "./konfigurasi.js";

const simpanan = new Map(); // cache sederhana per sesi

async function ambilJson(path) {
  if (simpanan.has(path)) return simpanan.get(path);
  const janji = fetch(alamatData(path)).then((res) => {
    if (!res.ok) throw new Error(`Gagal memuat ${path} (HTTP ${res.status})`);
    return res.json();
  });
  simpanan.set(path, janji);
  try {
    return await janji;
  } catch (e) {
    simpanan.delete(path);
    throw e;
  }
}

/** Daftar negara + jumlah channel. Indonesia selalu paling atas. */
export function ambilIndeks() {
  return ambilJson("data/channels/index.json");
}

/** Semua channel satu negara, lengkap dengan daftar sumber failover. */
export function ambilNegara(kode) {
  return ambilJson(`data/channels/by-country/${String(kode).toUpperCase()}.json`);
}

/** Daftar ringkas channel Indonesia (tanpa URL stream, cepat dimuat). */
export function ambilIndonesiaRingkas() {
  return ambilJson("data/channels/indonesia-ringkas.json");
}

/** Saring channel berdasarkan kata kunci nama/kategori. */
export function saring(daftar, kata) {
  const q = String(kata || "").trim().toLowerCase();
  if (!q) return daftar;
  return daftar.filter(
    (c) =>
      c.nama.toLowerCase().includes(q) ||
      (c.kategori || []).some((k) => k.toLowerCase().includes(q)),
  );
}

/** Buang channel dewasa. Dipakai di Smart TV dan Android secara bawaan. */
export function tanpaDewasa(daftar) {
  return daftar.filter((c) => !c.nsfw);
}
