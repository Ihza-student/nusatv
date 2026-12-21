// NUSA TV — inti bersama semua halaman web.
// - Tema dibaca saat jalan dari ../data/schema/tema.json (wajib gelap).
// - Channel dibaca dari ../data/channels/index.json dan ../data/channels/by-country/KODE.json.
// - Pengaturan pengguna disimpan di perangkat ini (localStorage).

/* ================= Konfigurasi & database ================= */

const bawaan = { basisData: "..", proxy: null, kualitasAwal: "auto", batasKartu: 300 };
export const konfigurasi = { ...bawaan, ...(window.NUSATV_CONFIG || {}) };

export function alamatData(path) {
  const basis = String(konfigurasi.basisData || "").replace(/\/+$/, "");
  const bersih = String(path).replace(/^\/+/, "");
  return basis ? `${basis}/${bersih}` : bersih;
}

export function lewatProxy(url) {
  if (!konfigurasi.proxy) return url;
  return konfigurasi.proxy + encodeURIComponent(url);
}

const simpananJson = new Map();
export async function ambilJson(path, opsi = {}) {
  if (!opsi.segar && simpananJson.has(path)) return simpananJson.get(path);
  const janji = fetch(alamatData(path), opsi.segar ? { cache: "no-cache" } : undefined).then((res) => {
    if (!res.ok) throw new Error(`Gagal memuat ${path} (kode ${res.status})`);
    return res.json();
  });
  simpananJson.set(path, janji);
  try { return await janji; } catch (e) { simpananJson.delete(path); throw e; }
}

export const KODE_PLAYLIST = "_PL";

/** Daftar negara + jumlah channel. */
export function ambilIndeks(opsi) { return ambilJson("data/channels/index.json", opsi); }

/** Semua channel satu negara. Kode khusus _PL = gabungan playlist milik pengguna. */
export async function ambilNegara(kode) {
  if (kode === KODE_PLAYLIST) {
    const channel = [];
    for (const p of urutkanPlaylist()) for (const c of p.channel || []) channel.push(c);
    return { negara: KODE_PLAYLIST, negaraNama: "Playlist saya", jumlah: channel.length, channel };
  }
  const data = await ambilJson(`data/channels/by-country/${String(kode).toUpperCase()}.json`);
  const daftar = (data.channel || []).map((c, i) => (c._no ? c : Object.assign(c, { _no: i + 1 })));
  return { ...data, channel: daftar };
}

/* ================= Tema dari database ================= */

const temaCadangan = {
  warna: { bg: "#0B0B0F", surface: "#16161C", elevated: "#1F1F28", primary: "#E50914", live: "#22D3EE",
    success: "#22C55E", warning: "#F59E0B", outline: "#303036", teks: "#FFFFFF", teks2: "#A1A1AA", merekC: "#FF5B36" },
  radius: { sm: "4px", md: "8px", lg: "12px" },
  huruf: { keluarga: "Inter, 'Segoe UI', system-ui, sans-serif", normal: "18px", besar: "22px", tv: "28px" },
  sentuh: { normal: "56px", besar: "64px", tv: "72px" },
  platform: { web: { padding: "24px" } },
};

export async function siapkanTema() {
  let tema = temaCadangan;
  try {
    const t = await ambilJson("data/schema/tema.json", { segar: true });
    if (t && t.warna) tema = t;
  } catch { /* cadangan gelap tetap dipakai */ }
  const akar = document.documentElement;
  const set = (n, v) => { if (v) akar.style.setProperty(n, v); };
  akar.style.setProperty("color-scheme", "dark"); // tidak ada varian terang
  const w = tema.warna || {};
  set("--bg", w.bg); set("--surface", w.surface); set("--elevated", w.elevated); set("--primary", w.primary);
  set("--live", w.live); set("--success", w.success); set("--warning", w.warning); set("--outline", w.outline);
  set("--teks", w.teks); set("--teks2", w.teks2); set("--merek-c", w.merekC);
  // Radius: sm = lencana 4px, md = tombol 8px, lg = kartu 12px (sama dengan Stitch sm/DEFAULT/md).
  const r = tema.radius || {};
  set("--r-sm", r.sm); set("--r", r.md); set("--r-md", r.lg);
  const h = tema.huruf || {};
  set("--huruf", h.keluarga); set("--body-normal", h.normal); set("--body-besar", h.besar); set("--body-ekstra", h.tv);
  const s = tema.sentuh || {};
  set("--sentuh-normal", s.normal); set("--sentuh-besar", s.besar); set("--sentuh-ekstra", s.tv);
  const p = (tema.platform || {}).web || {};
  set("--padding", p.padding);
  if (w.bg) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", w.bg);
  return tema;
}

/* ================= Simpanan perangkat ================= */

export const simpan = {
  ambil(k, cadangan) {
    try { const v = localStorage.getItem("nusatv." + k); return v == null ? cadangan : JSON.parse(v); } catch { return cadangan; }
  },
  taruh(k, v) {
    try { localStorage.setItem("nusatv." + k, JSON.stringify(v)); return true; } catch { return false; }
  },
  hapus(k) { try { localStorage.removeItem("nusatv." + k); } catch { /* abaikan */ } },
};

export function negaraAktif() { return simpan.ambil("negara", "ID"); }

export function ukuranHuruf() { return simpan.ambil("ukuran", "normal"); }
export function aturUkuran(u) {
  simpan.taruh("ukuran", u);
  document.documentElement.dataset.ukuran = u;
  document.querySelectorAll("[data-saklar-huruf]").forEach((b) => b.setAttribute("aria-checked", String(u !== "normal")));
  document.dispatchEvent(new CustomEvent("nusatv:ukuran", { detail: u }));
}
export function aturKontras(aktif) {
  simpan.taruh("kontras", !!aktif);
  if (aktif) document.documentElement.dataset.kontras = "tinggi"; else delete document.documentElement.dataset.kontras;
}

/* ---------- daftar saya & riwayat ---------- */
function ringkas(ch) {
  return { id: ch.id, nama: ch.nama, negara: ch.negara, negaraNama: ch.negaraNama, kategori: ch.kategori || [],
    bahasa: ch.bahasa || [], nsfw: !!ch.nsfw, logo: ch.logo || null, situs: ch.situs || null,
    jumlahSumber: (ch.sumber || []).length || ch.jumlahSumber || 0, kualitasMaks: kualitasMaks(ch) };
}
export function daftarSaya() { return simpan.ambil("favorit", []); }
export function diDaftar(id) { return daftarSaya().some((c) => c.id === id); }
export function alihDaftar(ch) {
  let d = daftarSaya();
  const ada = d.some((c) => c.id === ch.id);
  d = ada ? d.filter((c) => c.id !== ch.id) : [ringkas(ch), ...d];
  simpan.taruh("favorit", d.slice(0, 200));
  toast(ada ? `${ch.nama} dihapus dari Daftar Saya` : `${ch.nama} ditambahkan ke Daftar Saya`);
  return !ada;
}
export function riwayat() { return simpan.ambil("riwayat", []); }
export function catatRiwayat(ch) {
  const d = riwayat().filter((c) => c.id !== ch.id);
  d.unshift({ ...ringkas(ch), waktu: Date.now() });
  simpan.taruh("riwayat", d.slice(0, 24));
}
export function catatGagal(id, gagal) {
  const g = simpan.ambil("gagal", {});
  if (gagal) g[id] = Date.now(); else delete g[id];
  simpan.taruh("gagal", g);
}
export function pernahGagal(id) {
  const t = simpan.ambil("gagal", {})[id];
  return !!t && Date.now() - t < 7 * 24 * 3600 * 1000; // dianggap mati selama 7 hari
}

/* ---------- playlist milik pengguna ---------- */
export function playlistSaya() { return simpan.ambil("playlist", []); }
export function urutanSumber() {
  const ids = ["db", ...playlistSaya().map((p) => p.id)];
  const u = simpan.ambil("urutanSumber", []).filter((x) => ids.includes(x));
  for (const x of ids) if (!u.includes(x)) u.push(x);
  return u;
}
export function urutkanPlaylist() {
  const pl = playlistSaya();
  return urutanSumber().filter((x) => x !== "db").map((id) => pl.find((p) => p.id === id)).filter(Boolean);
}
export function pindahOtomatis() { return simpan.ambil("pindahOtomatis", true); }

/* ---------- kontrol orang tua & profil ---------- */
export const KATEGORI_ANAK = ["kids", "family", "education", "animation"];
export const KATEGORI_7 = [...KATEGORI_ANAK, "music", "documentary", "culture", "outdoor", "cooking", "travel", "science", "lifestyle", "relax", "weather", "classic"];
export function orangTua() {
  return { aktif: true, pin: null, batas: "13", kategoriBlokir: ["xxx"], channelBlokir: [], sembunyikan: true, pinSaatMulai: false,
    ...simpan.ambil("orangTua", {}) };
}
export function simpanOrangTua(o) { simpan.taruh("orangTua", o); document.dispatchEvent(new CustomEvent("nusatv:saring")); }
export const PROFIL_BAWAAN = [
  { id: "p1", nama: "Bapak", anak: false }, { id: "p2", nama: "Ibu", anak: false },
  { id: "p3", nama: "Dika", anak: false }, { id: "p4", nama: "Anak", anak: true },
];
export function daftarProfil() { return simpan.ambil("profil", PROFIL_BAWAAN); }
export function profilAktif() {
  const id = simpan.ambil("profilAktif", "p1");
  const d = daftarProfil();
  return d.find((p) => p.id === id) || d[0];
}
export function inisial(nama) {
  const k = String(nama || "?").replace(/[^\p{L}\p{N} ]/gu, " ").trim().split(/\s+/).filter(Boolean);
  if (!k.length) return "?";
  return (k.length === 1 ? k[0].slice(0, 2) : k[0][0] + k[1][0]).toUpperCase();
}

/** Apakah channel boleh tampil untuk profil & kontrol orang tua saat ini. */
export function bolehTampil(ch) {
  const o = orangTua();
  const anak = profilAktif()?.anak;
  if (!o.aktif && !anak) return true;
  const kat = ch.kategori || [];
  const batas = anak ? "semua" : o.batas;
  if (ch.nsfw && batas !== "18") return false;
  if (kat.some((k) => o.kategoriBlokir.includes(k))) return false;
  if (o.channelBlokir.includes(ch.id) && (o.sembunyikan || anak)) return false;
  if (batas === "semua") return kat.some((k) => KATEGORI_ANAK.includes(k));
  if (batas === "7") return kat.some((k) => KATEGORI_7.includes(k));
  return true;
}
export function terkunci(ch) { const o = orangTua(); return o.aktif && o.channelBlokir.includes(ch.id); }

/* ================= Teks & format Indonesia ================= */

const NAMA_KATEGORI = {
  general: "Umum", news: "Berita", sports: "Olahraga", movies: "Film", kids: "Anak", music: "Musik", documentary: "Dokumenter",
  religious: "Religi", entertainment: "Hiburan", lifestyle: "Gaya hidup", culture: "Budaya", education: "Edukasi",
  legislative: "Parlemen", interactive: "Interaktif", business: "Bisnis", cooking: "Kuliner", family: "Keluarga",
  animation: "Animasi", auto: "Otomotif", classic: "Klasik", comedy: "Komedi", outdoor: "Alam terbuka", relax: "Santai",
  science: "Sains", series: "Serial", shop: "Belanja", travel: "Wisata", weather: "Cuaca", xxx: "Dewasa", public: "Publik", woman: "Wanita",
  undefined: "Lainnya",
};
export function namaKategori(k) {
  if (!k) return "Lainnya";
  return NAMA_KATEGORI[k] || String(k).charAt(0).toUpperCase() + String(k).slice(1);
}

let pengNegara, pengBahasa;
try { pengNegara = new Intl.DisplayNames(["id"], { type: "region" }); } catch { /* browser lama */ }
try { pengBahasa = new Intl.DisplayNames(["id"], { type: "language" }); } catch { /* browser lama */ }
export function namaNegara(kode, cadangan) {
  if (kode === KODE_PLAYLIST) return "Playlist saya";
  const k = kode === "UK" ? "GB" : String(kode || "").toUpperCase();
  try { const n = pengNegara?.of(k); if (n && n !== k) return n; } catch { /* kode tidak dikenal */ }
  return cadangan || kode;
}
export function namaBahasa(kode) {
  try { const n = pengBahasa?.of(kode); if (n && n !== kode) return n.charAt(0).toUpperCase() + n.slice(1); } catch { /* abaikan */ }
  return String(kode || "").toUpperCase();
}
export const angka = (n) => Number(n || 0).toLocaleString("id-ID");
export const dua = (n) => String(n).padStart(2, "0");
export const jam = (d) => `${dua(d.getHours())}:${dua(d.getMinutes())}`;
export function waktuLalu(t) {
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return "baru saja";
  if (s < 3600) return `${Math.round(s / 60)} menit lalu`;
  if (s < 86400) return `${Math.round(s / 3600)} jam lalu`;
  return `${Math.round(s / 86400)} hari lalu`;
}

export function tinggiKualitas(q) { const m = /(\d{3,4})/.exec(String(q || "")); return m ? +m[1] : 0; }
export function kualitasMaks(ch) {
  if (ch.kualitasMaks != null) return ch.kualitasMaks;
  return Math.max(0, ...(ch.sumber || []).map((s) => tinggiKualitas(s.kualitas)));
}
export function kelasKualitas(ch) {
  const h = kualitasMaks(ch);
  if (h >= 2160) return "4K"; if (h >= 1080) return "FHD"; if (h >= 720) return "HD"; return "SD";
}
export function teksKualitas(ch) { const h = kualitasMaks(ch); return h ? `${h}p` : "kualitas otomatis"; }
export function jumlahSumber(ch) { return (ch.sumber || []).length || ch.jumlahSumber || 0; }

/** Warna latar (hue) tetap untuk satu channel, supaya kartunya tidak polos. */
export function hue(teks) {
  let h = 0; for (const c of String(teks)) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}
/** Jendela 3 jam panduan: mulai dari setengah jam saat ini. */
export function jendelaWaktu(sekarang = new Date()) {
  const mulai = new Date(sekarang); mulai.setSeconds(0, 0);
  mulai.setMinutes(sekarang.getMinutes() < 30 ? 0 : 30);
  const persen = ((sekarang - mulai) / (180 * 60000)) * 100;
  return { mulai, persen };
}
/** Progres jam berjalan (dipakai untuk bilah tipis pada kartu langsung). */
export function progresJam(d = new Date()) { return ((d.getMinutes() * 60 + d.getSeconds()) / 3600) * 100; }

/* ================= Ikon (SVG buatan sendiri, garis 2px) ================= */

const P = {
  search: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  expand_more: '<path d="M6 9l6 6 6-6"/>', expand_less: '<path d="M6 15l6-6 6 6"/>',
  chevron_left: '<path d="M15 6l-6 6 6 6"/>', chevron_right: '<path d="M9 6l6 6-6 6"/>',
  arrow_forward: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  skip_next: '<path d="M6 5l10 7-10 7z"/><path d="M18 5v14"/>',
  text_fields: '<path d="M3 7V5h11v2M8.5 5v14M6.5 19h4M14 12v-1.5h7V12M17.5 10.5V19M16 19h3"/>',
  notifications: '<path d="M18 16V11a6 6 0 0 0-12 0v5l-2 2h16z"/><path d="M10 21h4"/>',
  play: '<path class="ikon-isi" d="M8 5v14l11-7z"/>',
  pause: '<rect class="ikon-isi" x="6" y="5" width="4" height="14" rx="1"/><rect class="ikon-isi" x="14" y="5" width="4" height="14" rx="1"/>',
  add: '<path d="M12 5v14M5 12h14"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
  replay: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/><text x="12" y="15.2" text-anchor="middle" font-size="7" font-weight="700" fill="currentColor" stroke="none" font-family="Inter,sans-serif">30</text>',
  forward: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v4h-4"/><text x="12" y="15.2" text-anchor="middle" font-size="7" font-weight="700" fill="currentColor" stroke="none" font-family="Inter,sans-serif">30</text>',
  volume_up: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
  volume_off: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/>',
  cc: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10.5 10H9a1.5 1.5 0 0 0-1.5 1.5v1A1.5 1.5 0 0 0 9 14h1.5M16.5 10H15a1.5 1.5 0 0 0-1.5 1.5v1A1.5 1.5 0 0 0 15 14h1.5"/>',
  graphic_eq: '<path d="M4 10v4M8 6v12M12 9v6M16 4v16M20 10v4"/>',
  hd: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9v6M7 12h3.5M10.5 9v6M13.5 9v6h1.5a3 3 0 0 0 0-6z"/>',
  pip: '<rect x="3" y="5" width="18" height="14" rx="2"/><rect class="ikon-isi" x="12" y="11" width="6" height="5" rx="1"/>',
  theater: '<rect x="2" y="7" width="20" height="10" rx="2"/>',
  fullscreen: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  fullscreen_exit: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
  grid_view: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
  view_list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  playlist_add: '<path d="M4 6h12M4 12h12M4 18h7M18 14v6M15 17h6"/>',
  playlist_play: '<path d="M4 6h12M4 12h12M4 18h6"/><path class="ikon-isi" d="M15 15v6l5-3z"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  group: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 7M18 13.5a7 7 0 0 1 4 6.5"/>',
  tune: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  verified: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  accessibility: '<circle cx="12" cy="4.5" r="1.5"/><path d="M5 8l7 1.2L19 8M12 9.2V14M9 21l3-7 3 7"/>',
  tv: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M8 21h8M9 2.5l3 3.5 3-3.5"/>',
  credit_card: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01"/>',
  logout: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l-5-5 5-5M5 12h11"/>',
  drag: '<circle class="ikon-isi" cx="9" cy="6" r="1.4"/><circle class="ikon-isi" cx="15" cy="6" r="1.4"/><circle class="ikon-isi" cx="9" cy="12" r="1.4"/><circle class="ikon-isi" cx="15" cy="12" r="1.4"/><circle class="ikon-isi" cx="9" cy="18" r="1.4"/><circle class="ikon-isi" cx="15" cy="18" r="1.4"/>',
  visibility: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  visibility_off: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M3 3l18 18"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v4h-4"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  warning: '<path d="M12 3l10 18H2z"/><path d="M12 10v4M12 17.5v.01"/>',
  block: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
};
export function ikon(nama, kelas = "") {
  return `<svg class="ikon ${kelas}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[nama] || ""}</svg>`;
}
export function isiIkon(akar = document) {
  akar.querySelectorAll("i[data-ikon]").forEach((i) => { i.outerHTML = ikon(i.dataset.ikon, i.className); });
}

/* ================= Bantuan DOM ================= */

export const $ = (s, a = document) => a.querySelector(s);
export const $$ = (s, a = document) => [...a.querySelectorAll(s)];
export function esc(t) {
  return String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
export function el(html) { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; }

export function toast(pesan, jenis = "info") {
  let w = $(".toast-wadah");
  if (!w) { w = el('<div class="toast-wadah" role="status" aria-live="polite"></div>'); document.body.append(w); }
  const t = el(`<div class="toast ${jenis === "galat" ? "galat" : ""}">${esc(pesan)}</div>`);
  w.append(t);
  setTimeout(() => t.remove(), 4500);
}

/** Bendera kecil: beberapa negara digambar, sisanya kotak kode negara. */
export function bendera(kode, besar = false) {
  const k = String(kode || "").toUpperCase();
  const g = {
    ID: '<rect width="28" height="10" fill="#E50914"/><rect y="10" width="28" height="10" fill="#FFFFFF"/>',
    MC: '<rect width="28" height="10" fill="#E50914"/><rect y="10" width="28" height="10" fill="#FFFFFF"/>',
    US: '<rect width="28" height="20" fill="#FFFFFF"/><rect width="28" height="3" fill="#E50914"/><rect y="6" width="28" height="3" fill="#E50914"/><rect y="12" width="28" height="3" fill="#E50914"/><rect y="17" width="28" height="3" fill="#E50914"/><rect width="12" height="11" fill="#1E3A8A"/>',
    UK: '<rect width="28" height="20" fill="#1E3A8A"/><path d="M0 0L28 20M28 0L0 20" stroke="#FFFFFF" stroke-width="3"/><path d="M14 0V20M0 10H28" stroke="#FFFFFF" stroke-width="5"/><path d="M14 0V20M0 10H28" stroke="#E50914" stroke-width="3"/>',
    JP: '<rect width="28" height="20" fill="#FFFFFF"/><circle cx="14" cy="10" r="5" fill="#E50914"/>',
    FR: '<rect width="9" height="20" fill="#1E3A8A"/><rect x="9" width="10" height="20" fill="#FFFFFF"/><rect x="19" width="9" height="20" fill="#E50914"/>',
    IT: '<rect width="9" height="20" fill="#15803D"/><rect x="9" width="10" height="20" fill="#FFFFFF"/><rect x="19" width="9" height="20" fill="#E50914"/>',
    DE: '<rect width="28" height="7" fill="#0B0B0F"/><rect y="7" width="28" height="6" fill="#E50914"/><rect y="13" width="28" height="7" fill="#F59E0B"/>',
    RU: '<rect width="28" height="7" fill="#FFFFFF"/><rect y="7" width="28" height="6" fill="#1E3A8A"/><rect y="13" width="28" height="7" fill="#E50914"/>',
    NL: '<rect width="28" height="7" fill="#E50914"/><rect y="7" width="28" height="6" fill="#FFFFFF"/><rect y="13" width="28" height="7" fill="#1E3A8A"/>',
    IN: '<rect width="28" height="7" fill="#F59E0B"/><rect y="7" width="28" height="6" fill="#FFFFFF"/><rect y="13" width="28" height="7" fill="#15803D"/><circle cx="14" cy="10" r="2.2" fill="none" stroke="#1E3A8A" stroke-width="1"/>',
  };
  g.GB = g.UK;
  if (k === KODE_PLAYLIST) return ikon("playlist_play");
  if (g[k]) return `<svg class="bendera" viewBox="0 0 28 20" ${besar ? 'width="36" height="24"' : 'width="20" height="14"'} aria-hidden="true">${g[k]}</svg>`;
  return `<span class="bendera-kode" aria-hidden="true">${esc(k.slice(0, 3))}</span>`;
}

/** Gambar logo channel; kalau gagal dimuat, diganti inisial. */
export function logoHtml(ch, kelas = "logo-kanal") {
  if (!ch.logo) return `<span class="inisial">${esc(inisial(ch.nama))}</span>`;
  return `<img class="${kelas}" src="${esc(ch.logo)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-inisial="${esc(inisial(ch.nama))}">`;
}
document.addEventListener("error", (e) => {
  const img = e.target;
  if (img instanceof HTMLImageElement && img.dataset.inisial) {
    const span = document.createElement("span");
    span.className = img.classList.contains("logo-kanal") ? "inisial" : "";
    span.textContent = img.dataset.inisial;
    img.replaceWith(span);
  }
}, true);

export function alamatPutar(ch) {
  return `tv-langsung.html?negara=${encodeURIComponent(ch.negara)}&ch=${encodeURIComponent(ch.id)}`;
}
export function putar(ch) { location.href = alamatPutar(ch); }

/**
 * Kartu channel 16:9 sesuai desain Stitch.
 * opsi.meta: teks abu-abu; opsi.bar: "langsung" | "merah" | null; opsi.gaya: "beranda" | "direktori"
 */
export function kartuChannel(ch, opsi = {}) {
  const gaya = opsi.gaya || "beranda";
  const kunci = terkunci(ch);
  const meta = opsi.meta ?? `${namaNegara(ch.negara, ch.negaraNama)} · ${teksKualitas(ch)}`;
  const ada = diDaftar(ch.id);
  const bar = opsi.bar === undefined ? "langsung" : opsi.bar;
  const isiDirektori = `
      <h3 class="potong">${esc(ch.nama)}</h3>
      <div class="negara">${bendera(ch.negara)}<span class="meta potong angka">${esc(namaNegara(ch.negara, ch.negaraNama))} · No. ${ch._no || "–"}</span></div>
      <p class="acara potong">${esc((ch.kategori || []).map(namaKategori).join(", ") || "Umum")}</p>
      <p class="meta angka sembunyi-saat-hover">${jumlahSumber(ch)} sumber · hingga ${esc(teksKualitas(ch))}</p>
      <div class="aksi-besar">
        <button type="button" class="tombol tombol-utama" data-aksi="putar">${ikon("play")}<span>Tonton</span></button>
        <button type="button" class="tombol-ikon" data-aksi="daftar" aria-label="${ada ? "Hapus dari Daftar Saya" : "Tambah ke Daftar Saya"}" title="${ada ? "Hapus dari Daftar Saya" : "Tambah ke Daftar Saya"}">${ikon(ada ? "check" : "add")}</button>
      </div>`;
  const isiBeranda = `
      <h3 class="potong">${esc(ch.nama)}</h3>
      <div class="baris-meta">
        <p class="meta potong angka">${esc(meta)}</p>
        <div class="aksi-cepat">
          <button type="button" class="utama" data-aksi="putar" aria-label="Tonton ${esc(ch.nama)}" title="Tonton siaran langsung">${ikon("play")}</button>
          <button type="button" data-aksi="daftar" aria-label="${ada ? "Hapus dari Daftar Saya" : "Tambah ke Daftar Saya"}" title="${ada ? "Hapus dari Daftar Saya" : "Tambah ke Daftar Saya"}">${ikon(ada ? "check" : "add")}</button>
          <button type="button" data-aksi="info" aria-label="Info lengkap" title="Info lengkap">${ikon("info")}</button>
        </div>
      </div>`;
  const k = el(`
    <article class="kartu ${gaya === "direktori" ? "sudut-kecil" : ""}" tabindex="0" aria-label="${esc(ch.nama)}">
      <div class="kartu-gambar" style="--hue:${hue(ch.id)}">
        ${logoHtml(ch)}
        ${kunci ? `<span class="kunci-pojok" title="Dikunci orang tua">${ikon("lock")}</span>` : ""}
        <div class="kartu-lapis"><span class="putar-bulat" aria-hidden="true">${ikon("play")}</span></div>
        ${bar ? `<div class="kartu-bar ${bar === "merah" ? "merah" : ""}"><div style="width:${(opsi.persen ?? progresJam()).toFixed(1)}%"></div></div>` : ""}
      </div>
      <div class="kartu-isi">${gaya === "direktori" ? isiDirektori : isiBeranda}</div>
    </article>`);
  k.addEventListener("click", (e) => {
    const b = e.target.closest("[data-aksi]");
    const aksi = b?.dataset.aksi || "putar";
    e.stopPropagation();
    if (aksi === "daftar") {
      const masuk = alihDaftar(ch);
      b.innerHTML = ikon(masuk ? "check" : "add");
      b.setAttribute("aria-label", masuk ? "Hapus dari Daftar Saya" : "Tambah ke Daftar Saya");
    } else if (aksi === "info") tampilkanInfo(ch);
    else putar(ch);
  });
  k.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target === k) putar(ch); });
  return k;
}

export function kerangkaKartu(n = 4) {
  return Array.from({ length: n }, () => '<div class="kartu-kerangka kerangka"><div class="g"></div><div class="t"></div><div class="t"></div></div>').join("");
}

/* ================= Dialog ================= */

export function bukaDialog(html, saatBuka) {
  const d = el(`<dialog>${html}</dialog>`);
  document.body.append(d);
  d.addEventListener("close", () => d.remove());
  d.addEventListener("click", (e) => {
    if (e.target === d || e.target.closest("[data-tutup]")) d.close();
  });
  isiIkon(d);
  d.showModal();
  saatBuka?.(d);
  return d;
}

export function tampilkanInfo(ch) {
  const sumber = ch.sumber || [];
  const ada = diDaftar(ch.id);
  const o = orangTua();
  const diblokir = o.channelBlokir.includes(ch.id);
  bukaDialog(`
    <div class="dialog-isi">
      <div class="dialog-kepala">
        <div style="display:flex;align-items:center;gap:16px;min-width:0">
          <span class="ubin-logo" style="width:64px;height:64px">${ch.logo ? `<img src="${esc(ch.logo)}" alt="" referrerpolicy="no-referrer" data-inisial="${esc(inisial(ch.nama))}">` : esc(inisial(ch.nama))}</span>
          <h2>${esc(ch.nama)}</h2>
        </div>
        <button type="button" class="tombol-ikon" data-tutup aria-label="Tutup">${ikon("close")}</button>
      </div>
      <dl class="info-tabel">
        <dt>Negara</dt><dd>${esc(namaNegara(ch.negara, ch.negaraNama))}</dd>
        <dt>Kategori</dt><dd>${esc((ch.kategori || []).map(namaKategori).join(", ") || "Umum")}</dd>
        <dt>Bahasa</dt><dd>${esc((ch.bahasa || []).map(namaBahasa).join(", ") || "Belum tercatat")}</dd>
        <dt>Sumber siaran</dt><dd class="angka">${sumber.length ? sumber.map((s, i) => `${i + 1}. ${esc(s.kualitas || "otomatis")}`).join(" · ") : `${jumlahSumber(ch)} sumber`}</dd>
        ${ch.situs ? `<dt>Situs resmi</dt><dd><a href="${esc(ch.situs)}" target="_blank" rel="noopener">${esc(ch.situs)}</a></dd>` : ""}
      </dl>
      <p class="ringkas">Kalau satu sumber gagal, NUSA TV otomatis pindah ke sumber berikutnya.</p>
      <div class="baris-aksi">
        <a class="tombol tombol-utama" href="${alamatPutar(ch)}">${ikon("play")}<span>Tonton sekarang</span></a>
        <button type="button" class="tombol tombol-kedua" data-ubah="daftar">${ikon(ada ? "check" : "add")}<span>${ada ? "Ada di Daftar Saya" : "Tambah ke Daftar Saya"}</span></button>
        <button type="button" class="tombol tombol-hantu" data-ubah="blokir">${ikon("block")}<span>${diblokir ? "Buka blokir" : "Blokir channel ini"}</span></button>
      </div>
    </div>`, (d) => {
    d.querySelector('[data-ubah="daftar"]').addEventListener("click", (e) => {
      const masuk = alihDaftar(ch);
      e.currentTarget.innerHTML = `${ikon(masuk ? "check" : "add")}<span>${masuk ? "Ada di Daftar Saya" : "Tambah ke Daftar Saya"}</span>`;
    });
    d.querySelector('[data-ubah="blokir"]').addEventListener("click", async () => {
      const ot = orangTua();
      if (!(await mintaPin("Masukkan PIN untuk mengubah daftar blokir"))) return;
      ot.channelBlokir = ot.channelBlokir.includes(ch.id) ? ot.channelBlokir.filter((x) => x !== ch.id) : [...ot.channelBlokir, ch.id];
      simpanOrangTua(ot);
      toast(ot.channelBlokir.includes(ch.id) ? `${ch.nama} diblokir` : `Blokir ${ch.nama} dibuka`);
      d.close();
    });
  });
}

/** Minta PIN orang tua. Selesai true kalau benar atau belum ada PIN. */
export function mintaPin(judul = "Masukkan PIN orang tua") {
  const o = orangTua();
  if (!o.pin) return Promise.resolve(true);
  return new Promise((selesai) => {
    let hasil = false;
    const d = bukaDialog(`
      <form class="dialog-isi" method="dialog">
        <div class="dialog-kepala"><h2>${esc(judul)}</h2><button type="button" class="tombol-ikon" data-tutup aria-label="Tutup">${ikon("close")}</button></div>
        <input class="masukan masukan-pin angka" type="password" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="PIN 4 angka" required pattern="[0-9]{4}">
        <p class="pesan-salah" hidden>PIN salah. Coba lagi.</p>
        <div class="baris-aksi" style="justify-content:flex-end">
          <button type="button" class="tombol tombol-sunyi" data-tutup>Batal</button>
          <button class="tombol tombol-utama">Lanjutkan</button>
        </div>
      </form>`, (dlg) => dlg.querySelector("input").focus());
    d.querySelector("form").addEventListener("submit", (e) => {
      const v = d.querySelector("input").value;
      if (v !== o.pin) { e.preventDefault(); d.querySelector(".pesan-salah").hidden = false; d.querySelector("input").select(); return; }
      hasil = true;
    });
    d.addEventListener("close", () => selesai(hasil));
  });
}

/* ================= Kepala halaman (dipakai semua halaman) ================= */

const NAV = [
  ["beranda", "Beranda", "index.html"], ["langsung", "TV Langsung", "tv-langsung.html"], ["channel", "Channel", "channel.html"],
  ["film", "Film", "channel.html?kategori=movies"], ["serial", "Serial", "channel.html?kategori=series"], ["daftar", "Daftar Saya", "channel.html?daftar=saya"],
];

function navAktif() {
  const hal = document.body.dataset.halaman;
  const q = new URLSearchParams(location.search);
  if (hal === "channel") {
    if (q.get("daftar") === "saya") return "daftar";
    if (q.get("kategori") === "movies") return "film";
    if (q.get("kategori") === "series") return "serial";
  }
  return hal;
}

function tutupSemuaPop(kecuali) {
  $$(".pop").forEach((p) => { if (p !== kecuali) p.hidden = true; });
  $$("[aria-expanded='true'][data-pop]").forEach((b) => { if (b.nextElementSibling !== kecuali && $(`#${b.dataset.pop}`) !== kecuali) b.setAttribute("aria-expanded", "false"); });
}
document.addEventListener("click", (e) => { if (!e.target.closest(".wadah-pop")) tutupSemuaPop(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") tutupSemuaPop(); });

function pasangPop(tombol, pop) {
  tombol.addEventListener("click", (e) => {
    e.stopPropagation();
    const buka = pop.hidden;
    tutupSemuaPop(pop);
    pop.hidden = !buka;
    tombol.setAttribute("aria-expanded", String(buka));
    if (buka) pop.querySelector("input,button,a")?.focus();
  });
}

export async function pasangKepala(opsi = {}) {
  const kepala = $(".kepala");
  if (!kepala) return;
  const aktif = navAktif();
  const nav = $(".navigasi", kepala);
  if (nav) nav.innerHTML = NAV.map(([k, t, h]) => `<a href="${h}"${k === aktif ? ' aria-current="page"' : ""}>${t}</a>`).join("");

  const kanan = $(".kepala-kanan", kepala);
  const profil = profilAktif();
  // Di HP kotak cari tidak dibuka dari awal (menutupi logo); cukup tombol cari yang membuka kotak selebar layar.
  const hpSempit = window.matchMedia("(max-width: 639px)").matches;
  const cariAwal = opsi.cariTerbuka ? new URLSearchParams(location.search).get("q") || "" : "";
  const tetapBuka = !!opsi.cariTerbuka && !hpSempit;
  kanan.innerHTML = `
    <div class="wadah-pop">
      <div class="kotak-cari ${tetapBuka ? "aktif" : ""}" id="kotakCari" ${tetapBuka ? "" : "hidden"}>
        ${ikon("search")}
        <input id="cariKepala" type="search" placeholder="Cari channel…" aria-label="Cari channel" autocomplete="off" value="${esc(cariAwal)}" aria-controls="saranCari">
        <button type="button" id="tutupCari" aria-label="${tetapBuka ? "Hapus pencarian" : "Tutup pencarian"}">${ikon("close")}</button>
      </div>
      <button type="button" class="bulat-kecil" id="bukaCari" title="Cari channel" aria-label="Buka pencarian" aria-expanded="false" ${tetapBuka ? "hidden" : ""}>${ikon("search")}</button>
      <div class="pop pop-saran" id="saranCari" role="listbox" aria-label="Saran channel" hidden></div>
    </div>
    <div class="wadah-pop sembunyi-hp">
      <button type="button" class="pil-kepala" id="tombolNegara" data-pop="popNegara" aria-haspopup="listbox" aria-expanded="false" title="Pilih negara siaran">
        ${ikon("globe")}<span class="label" id="labelNegara">${esc(namaNegara(negaraAktif()))}</span>${ikon("expand_more", "ikon-kecil")}
      </button>
      <div class="pop pop-negara" id="popNegara" hidden>
        <label class="isian">${ikon("search")}<span class="sr">Cari negara</span><input type="search" placeholder="Cari negara…" id="cariNegara" autocomplete="off"></label>
        <ul id="daftarNegara" role="listbox" aria-label="Negara"><li style="padding:12px 20px;color:var(--teks2)">Memuat daftar negara…</li></ul>
      </div>
    </div>
    <button type="button" class="pil-kepala sembunyi-hp" role="switch" aria-checked="${ukuranHuruf() !== "normal"}" data-saklar-huruf
      title="Perbesar huruf supaya lebih mudah dibaca" aria-label="Huruf lebih besar">
      ${ikon("text_fields")}<span class="label">Huruf lebih besar</span><span class="saklar-mini" aria-hidden="true"></span>
    </button>
    <div class="wadah-pop sembunyi-hp">
      <button type="button" class="bulat-kecil" data-pop="popLonceng" id="tombolLonceng" aria-expanded="false" title="Pemberitahuan" aria-label="Pemberitahuan">${ikon("notifications")}<span class="titik-merah" id="titikLonceng" hidden></span></button>
      <div class="pop pop-teks" id="popLonceng" hidden></div>
    </div>
    <div class="wadah-pop">
      <button type="button" class="pil-kepala pil-profil" id="tombolProfil" data-pop="popProfil" aria-haspopup="menu" aria-expanded="false" title="Akun dan profil" aria-label="Menu profil">
        <span class="avatar">${esc(inisial(profil?.nama))}</span>${ikon("expand_more", "ikon-kecil")}
      </button>
      <div class="pop pop-menu" id="popProfil" role="menu" hidden style="width:288px"></div>
    </div>
    <div class="wadah-pop tombol-menu">
      <button type="button" class="bulat-kecil" id="tombolMenu" data-pop="popMenu" aria-expanded="false" aria-label="Menu utama">${ikon("menu")}</button>
      <div class="pop pop-menu" id="popMenu" hidden style="width:260px">${NAV.map(([k, t, h]) => `<a href="${h}"${k === aktif ? ' aria-current="page"' : ""}>${t}</a>`).join("")}
        <hr><button type="button" class="item" data-saklar-huruf-menu>${ikon("text_fields")}<span>Huruf lebih besar</span></button></div>
    </div>`;

  // pencarian
  const kotak = $("#kotakCari"), buka = $("#bukaCari"), input = $("#cariKepala"), saran = $("#saranCari");
  buka.addEventListener("click", () => { kotak.hidden = false; buka.hidden = true; input.focus(); });
  $("#tutupCari").addEventListener("click", () => {
    if (tetapBuka) { input.value = ""; input.dispatchEvent(new Event("input")); input.focus(); return; }
    kotak.hidden = true; buka.hidden = false; saran.hidden = true; buka.focus();
  });
  let daftarSaran = [];
  let pilih = 0;
  const gambarSaran = async () => {
    const q = input.value.trim().toLowerCase();
    if (!q) { saran.hidden = true; return; }
    let semua = [];
    try { semua = (await ambilNegara(negaraAktif())).channel || []; } catch { /* abaikan */ }
    daftarSaran = semua.filter((c) => bolehTampil(c) && (c.nama.toLowerCase().includes(q) || (c.kategori || []).some((k) => namaKategori(k).toLowerCase().includes(q)))).slice(0, 5);
    pilih = 0;
    saran.innerHTML = daftarSaran.length
      ? daftarSaran.map((c, i) => `
        <a href="${alamatPutar(c)}" role="option" aria-selected="${i === 0}" class="${i === 0 ? "aktif" : ""}">
          <span style="display:flex;align-items:center;gap:16px;min-width:0">
            <span class="ubin-logo" style="width:40px;height:40px;background:var(--surface)">${c.logo ? `<img src="${esc(c.logo)}" alt="" referrerpolicy="no-referrer" data-inisial="${esc(inisial(c.nama))}">` : esc(inisial(c.nama))}</span>
            <span style="display:flex;flex-direction:column;gap:14px;min-width:0"><span class="potong" style="font-weight:500">${esc(c.nama)}</span><span class="teks2" style="font-size:.944rem">${esc(namaNegara(c.negara, c.negaraNama))}</span></span>
          </span>
          <span class="lencana">Langsung</span>
        </a>`).join("") + `<a href="channel.html?q=${encodeURIComponent(input.value.trim())}" style="min-height:56px;color:var(--live)">Lihat semua hasil untuk “${esc(input.value.trim())}”</a>`
      : `<p class="kosong">Tidak ada channel yang cocok di ${esc(namaNegara(negaraAktif()))}. <a href="channel.html?q=${encodeURIComponent(input.value.trim())}" style="color:var(--live)">Cari di direktori</a></p>`;
    saran.hidden = false;
  };
  input.addEventListener("input", () => { opsi.saatCari?.(input.value); gambarSaran(); });
  input.addEventListener("focus", () => { if (input.value.trim()) gambarSaran(); });
  input.addEventListener("keydown", (e) => {
    const item = $$("a[role=option]", saran);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!item.length) return;
      pilih = (pilih + (e.key === "ArrowDown" ? 1 : -1) + item.length) % item.length;
      item.forEach((a, i) => { a.classList.toggle("aktif", i === pilih); a.setAttribute("aria-selected", String(i === pilih)); });
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (item[pilih] && !saran.hidden) location.href = item[pilih].href;
      else location.href = `channel.html?q=${encodeURIComponent(input.value.trim())}`;
    }
  });

  // negara
  const popNegara = $("#popNegara");
  pasangPop($("#tombolNegara"), popNegara);
  ambilIndeks().then((indeks) => {
    const ul = $("#daftarNegara");
    const daftar = [...(playlistSaya().length ? [{ negara: KODE_PLAYLIST, nama: "Playlist saya", jumlah: playlistSaya().reduce((a, p) => a + (p.jumlah || 0), 0) }] : []), ...indeks.negara];
    const gambar = (q = "") => {
      const k = q.trim().toLowerCase();
      ul.innerHTML = daftar.filter((n) => !k || namaNegara(n.negara, n.nama).toLowerCase().includes(k) || n.nama.toLowerCase().includes(k))
        .map((n) => `<li><button type="button" role="option" data-kode="${esc(n.negara)}" class="${n.negara === negaraAktif() ? "aktif" : ""}" aria-selected="${n.negara === negaraAktif()}">
          <span style="display:flex;align-items:center;gap:12px">${bendera(n.negara)}<span>${esc(namaNegara(n.negara, n.nama))}</span></span><span class="teks2 angka">${angka(n.jumlah)}</span></button></li>`).join("")
        || '<li style="padding:12px 20px;color:var(--teks2)">Negara tidak ditemukan</li>';
    };
    gambar();
    $("#cariNegara").addEventListener("input", (e) => gambar(e.target.value));
    ul.addEventListener("click", (e) => {
      const b = e.target.closest("[data-kode]");
      if (!b) return;
      simpan.taruh("negara", b.dataset.kode);
      $("#labelNegara").textContent = namaNegara(b.dataset.kode);
      popNegara.hidden = true; $("#tombolNegara").setAttribute("aria-expanded", "false");
      gambar($("#cariNegara").value);
      document.dispatchEvent(new CustomEvent("nusatv:negara", { detail: b.dataset.kode }));
    });
  }).catch(() => { $("#daftarNegara").innerHTML = '<li style="padding:12px 20px;color:var(--teks2)">Daftar negara gagal dimuat.</li>'; });

  // huruf lebih besar
  const alihHuruf = () => aturUkuran(ukuranHuruf() === "normal" ? "besar" : "normal");
  $("[data-saklar-huruf]", kanan).addEventListener("click", alihHuruf);
  $("[data-saklar-huruf-menu]", kanan).addEventListener("click", alihHuruf);

  // pemberitahuan: channel di Daftar Saya yang baru gagal / info umum
  const gagal = daftarSaya().filter((c) => pernahGagal(c.id));
  $("#titikLonceng").hidden = gagal.length === 0;
  $("#popLonceng").innerHTML = `<h3 class="judul-sub">Pemberitahuan</h3>` + (gagal.length
    ? gagal.slice(0, 4).map((c) => `<p class="ringkas">${esc(c.nama)} gagal diputar baru-baru ini. Coba lagi nanti atau pilih sumber lain.</p>`).join("")
    : '<p class="ringkas">Belum ada pemberitahuan baru.</p>');
  pasangPop($("#tombolLonceng"), $("#popLonceng"));

  // profil
  const popProfil = $("#popProfil");
  const akun = simpan.ambil("akun", null);
  const halAkun = document.body.dataset.halaman === "akun";
  popProfil.innerHTML = daftarProfil().map((p) => `
      <button type="button" class="item profil ${p.id === profil?.id ? "aktif" : ""}" role="menuitem" data-profil="${esc(p.id)}" style="justify-content:space-between">
        <span style="display:flex;align-items:center;gap:12px"><span class="ubin-profil ${p.anak ? "anak" : ""}">${esc(inisial(p.nama))}</span><span>${esc(p.nama)}${p.anak ? " (Aman untuk anak)" : ""}</span></span>
        ${p.anak ? ikon("verified", "") : ""}
      </button>`).join("") + `
      <hr>
      <a href="akun.html#akun" role="menuitem">${ikon("person")}<span>Akun</span></a>
      <a href="akun.html#playlist" role="menuitem" ${halAkun ? 'aria-current="page"' : ""}>${ikon("playlist_play")}<span>Playlist &amp; sumber</span></a>
      <a href="akun.html#orang-tua" role="menuitem">${ikon("shield")}<span>Kontrol orang tua</span></a>
      <a href="akun.html#bantuan" role="menuitem">${ikon("help")}<span>Bantuan</span></a>
      <hr>
      ${akun ? `<button type="button" class="item" role="menuitem" data-keluar>${ikon("logout")}<span>Keluar</span></button>`
             : `<a href="masuk.html" role="menuitem">${ikon("logout")}<span>Masuk</span></a>`}`;
  pasangPop($("#tombolProfil"), popProfil);
  popProfil.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-profil]");
    if (b) {
      const lama = profilAktif();
      if (lama?.anak && b.dataset.profil !== lama.id && !(await mintaPin("Masukkan PIN untuk keluar dari profil anak"))) return;
      simpan.taruh("profilAktif", b.dataset.profil);
      location.reload();
    }
    if (e.target.closest("[data-keluar]")) { simpan.hapus("akun"); toast("Anda sudah keluar"); setTimeout(() => (location.href = "masuk.html"), 600); }
  });
  pasangPop($("#tombolMenu"), $("#popMenu"));
  pasangMuat(kepala);
}

/** Kepala tidak boleh meluap: kalau sempit, sembunyikan nama negara, lalu pindahkan navigasi ke tombol menu. */
function pasangMuat(kepala) {
  const tingkat = ["padat-1", "padat-cari", "padat-2"];
  const sesuaikan = () => {
    kepala.classList.remove(...tingkat);
    for (const t of tingkat) {
      const kiri = $(".kepala-kiri", kepala);
      const luap = kepala.scrollWidth > kepala.clientWidth + 1 || (kiri && kiri.scrollWidth > kiri.clientWidth + 1);
      if (!luap) break;
      kepala.classList.add(t);
    }
    // Kotak cari yang dipersempit memakai petunjuk pendek supaya tidak terpotong.
    const cari = $("#cariKepala", kepala);
    if (cari) cari.placeholder = kepala.classList.contains("padat-cari") && !kepala.classList.contains("padat-2") ? "Cari…" : "Cari channel…";
  };
  sesuaikan();
  let lebar = 0;
  if ("ResizeObserver" in window) {
    new ResizeObserver(([e]) => {
      const w = Math.round(e.contentRect.width);
      if (w !== lebar) { lebar = w; sesuaikan(); }
    }).observe(kepala);
  }
  window.addEventListener("resize", () => requestAnimationFrame(sesuaikan));
  window.addEventListener("load", sesuaikan);
  document.addEventListener("nusatv:ukuran", () => requestAnimationFrame(sesuaikan));
  document.fonts?.ready.then(sesuaikan);
}

/* ================= Kaki halaman ================= */

export function pasangKaki() {
  const kaki = $(".kaki");
  if (!kaki) return;
  kaki.innerHTML = `
    <div class="kaki-kolom">
      <div><h3>Perusahaan</h3><ul><li><a href="akun.html#bantuan">Tentang NUSA TV</a></li><li><a href="channel.html">Direktori Channel</a></li><li><a href="akun.html#bantuan">Pers &amp; Mitra</a></li></ul></div>
      <div><h3>Bantuan</h3><ul><li><a href="akun.html#bantuan">Pusat Bantuan</a></li><li><a href="akun.html#aksesibilitas">Panduan Aksesibilitas</a></li><li><a href="masuk.html#status">Arti pesan di layar</a></li></ul></div>
      <div><h3>Legal</h3><ul><li><a href="akun.html#bantuan">Ketentuan Penggunaan</a></li><li><a href="akun.html#bantuan">Kebijakan Privasi</a></li><li><a href="akun.html#bantuan">Preferensi Cookie</a></li></ul></div>
      <div><h3>Aplikasi</h3><ul><li><a href="akun.html#perangkat">Windows</a></li><li><a href="akun.html#perangkat">Android</a></li><li><a href="akun.html#perangkat">Smart TV</a></li></ul></div>
    </div>
    <div class="kaki-bawah">
      <div class="bahasa"><label for="pilihBahasa">Bahasa</label>
        <select id="pilihBahasa" class="pilihan"><option value="id" selected>Bahasa Indonesia</option></select></div>
      <p>Kualitas siaran menyesuaikan koneksi Anda secara otomatis</p>
    </div>
    <p class="kaki-sumber">Daftar channel dari <a href="https://github.com/iptv-org/iptv" target="_blank" rel="noopener">iptv-org</a> — siaran publik / free-to-air.
      Kalau ada channel yang tidak boleh ditayangkan, laporkan dan akan kami hapus.</p>`;
}

/* ================= Mulai halaman ================= */

export async function mulaiHalaman(opsi = {}) {
  document.documentElement.dataset.ukuran = ukuranHuruf();
  aturKontras(simpan.ambil("kontras", false));
  isiIkon();
  const tema = siapkanTema();
  pasangKepala(opsi);
  pasangKaki();
  await tema;
  // Minta PIN saat aplikasi dibuka (sekali per sesi)
  const o = orangTua();
  if (o.pin && o.pinSaatMulai && !sessionStorage.getItem("nusatv.pinOk")) {
    let ok = false;
    while (!ok) ok = await mintaPin("Masukkan PIN untuk membuka NUSA TV");
    sessionStorage.setItem("nusatv.pinOk", "1");
  }
}
