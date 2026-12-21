// Tampilan diambil dari database: data/schema/tema.json.
// Tema WAJIB gelap. Kalau database tidak terjangkau, cadangan gelap tetap dipakai.

import { alamatData } from "./konfigurasi.js";

export const temaCadangan = {
  wajibGelap: true,
  warna: {
    bg: "#0B0B0F", surface: "#16161C", elevated: "#1F1F28",
    primary: "#E50914", live: "#22D3EE", success: "#22C55E",
    warning: "#F59E0B", outline: "#303036",
    teks: "#FFFFFF", teks2: "#A1A1AA", merekC: "#FF5B36",
  },
  radius: { sm: "4px", md: "8px", lg: "12px", default: "6px" },
  huruf: { keluarga: "Inter, 'Segoe UI', system-ui, sans-serif", normal: "18px", besar: "22px", tv: "28px" },
  sentuh: { normal: "56px", besar: "64px", tv: "72px" },
  platform: {},
};

/** Ambil tema dari database. Selalu mengembalikan tema yang bisa dipakai. */
export async function ambilTema() {
  try {
    const res = await fetch(alamatData("data/schema/tema.json"), { cache: "no-cache" });
    if (!res.ok) throw new Error("status " + res.status);
    const tema = await res.json();
    if (tema && tema.warna) return tema;
    throw new Error("isi tema tidak lengkap");
  } catch {
    return temaCadangan;
  }
}

/**
 * Pasang tema ke CSS custom properties.
 * @param {object} tema hasil ambilTema()
 * @param {string} platform "web" | "smart-tv" | "android" | "desktop"
 */
export function pasangTema(tema, platform = "web") {
  const akar = document.documentElement;
  const set = (nama, nilai) => { if (nilai) akar.style.setProperty(nama, nilai); };

  // Tema gelap tidak bisa dimatikan dari database.
  akar.style.setProperty("color-scheme", "dark");

  const w = tema.warna || {};
  set("--bg", w.bg); set("--surface", w.surface); set("--elevated", w.elevated);
  set("--primary", w.primary); set("--live", w.live); set("--success", w.success);
  set("--warning", w.warning); set("--outline", w.outline);
  set("--teks", w.teks); set("--teks2", w.teks2); set("--merek-c", w.merekC);

  const r = tema.radius || {};
  set("--r-sm", r.sm); set("--r", r.default); set("--r-md", r.md); set("--r-lg", r.lg);

  const h = tema.huruf || {};
  set("--huruf", h.keluarga);
  set("--body", platform === "smart-tv" ? h.tv : h.normal);
  set("--body-besar", h.besar);

  const s = tema.sentuh || {};
  set("--sentuh", platform === "smart-tv" ? s.tv : s.normal);
  set("--sentuh-besar", s.besar);

  const p = (tema.platform || {})[platform] || {};
  set("--kolom-min", p.kolomMin);
  set("--padding", p.padding);
  set("--fokus-tebal", p.fokusTebal || "3px");

  akar.dataset.platform = platform;
  return tema;
}

/** Jalan pintas: ambil dari database lalu pasang. */
export async function siapkanTema(platform = "web") {
  return pasangTema(await ambilTema(), platform);
}
