// Direktori channel + pencarian global (desain WEB-03): tab kategori yang bisa diganti,
// pilihan negara cepat, rel saring di kiri, chip saringan aktif, kisi 3 kolom / tampilan daftar,
// halaman bernomor + "Muat lebih banyak", spanduk playlist.
// Semua data dari database JSON lewat inti.js — tidak ada daftar channel yang ditulis tangan.

import {
  $, $$, el, esc, ikon, ambilIndeks, ambilNegara, ambilRingkas, namaNegara, namaKategori, namaBahasa, bolehTampil, daftarSaya,
  kartuChannel, kerangkaKartu, bendera, angka, teksKualitas, kualitasMaks, kelasKualitas, jumlahSumber, pernahGagal,
  alamatPutar, alihDaftar, diDaftar, logoHtml, inisial, playlistSaya, simpan, toast, KODE_PLAYLIST, normalTeks,
  negaraPilih, aturNegaraPilih,
} from "./inti.js";

const PER_HALAMAN = 24;
const KUALITAS = ["SD", "HD", "FHD", "4K"];
const URUTAN = ["populer", "nomor", "az"];
const BATAS = { negara: 6, kategori: 8, bahasa: 6 };
const KATEGORI_UTAMA = [
  "news", "sports", "movies", "series", "kids", "music", "documentary", "entertainment", "religious",
  "education", "lifestyle", "cooking", "culture", "business", "travel", "science", "auto", "comedy",
  "animation", "family", "classic", "outdoor", "relax", "weather", "shop", "legislative", "public", "interactive",
];

/* ================= Keadaan halaman ================= */

const awal = new URLSearchParams(location.search);
const daftarParam = (n) => (awal.get(n) || "").split(",").map((x) => x.trim()).filter(Boolean);
const modeDaftar = awal.get("daftar") === "saya";

const st = {
  // Tanpa ?negara= berarti semua negara. Tidak ada lagi saringan Indonesia otomatis.
  negara: new Set(daftarParam("negara").map((x) => x.toUpperCase())),
  kategori: new Set(daftarParam("kategori").map((x) => x.toLowerCase())),
  kualitas: new Set(daftarParam("kualitas").map((x) => x.toUpperCase()).filter((x) => KUALITAS.includes(x))),
  bahasa: new Set(daftarParam("bahasa").map((x) => x.toLowerCase())),
  berfungsi: awal.get("berfungsi") !== "0",
  q: awal.get("q") || "",
  urut: URUTAN.includes(awal.get("urut")) ? awal.get("urut") : "populer",
  tampilan: simpan.ambil("tampilanDir", "kisi") === "daftar" ? "daftar" : "kisi",
  halaman: 1,
  muatan: 1,                 // jumlah halaman yang sedang tampil (bertambah lewat "Muat lebih banyak")
  terbuka: { negara: false, kategori: false, bahasa: false },
};

let indeks = null;
let dimuat = [];             // ringkasan semua channel + playlist (atau Daftar Saya)
let status = "muat";         // "muat" | "siap" | "galat"
let pesanGalat = "";
let tokenMuat = 0;
let hasilTerakhir = [];

/** Header: kotak cari selalu terbuka, mengetik langsung menyaring kisi ke semua channel. */
export const opsiKepala = {
  cariTerbuka: true,
  saatCari(teks) {
    const baru = String(teks || "");
    st.q = baru;
    // Pencarian selalu ke semua channel: saat mengetik kata kunci, buang semua saringan
    // (negara, kategori, kualitas, bahasa) supaya hasil tidak terbatas pada pilihan tadi.
    if (baru.trim()) {
      const adaSaringan = st.negara.size || st.kategori.size || st.kualitas.size || st.bahasa.size || !st.berfungsi;
      st.negara.clear(); st.kategori.clear(); st.kualitas.clear(); st.bahasa.clear();
      st.berfungsi = true;
      const cariNegara = $("#cariNegaraRel"); if (cariNegara) cariNegara.value = "";
      if (adaSaringan || negaraPilih()) aturNegaraPilih("");
    }
    ulangHalaman();
    sinkronUrl();
    if (status !== "muat" || dimuat.length) { gambarSaring(); gambarHasil(); }
  },
};

/* ================= Bantuan ================= */

function ulangHalaman() { st.halaman = 1; st.muatan = 1; }

function teksNegara(kode) {
  if (kode === KODE_PLAYLIST) return "Playlist saya";
  const n = indeks?.negara?.find((x) => x.negara === kode);
  return namaNegara(kode, n?.nama);
}

/** Channel milik pengguna ditandai _playlist; ia hanya tampil di saringan "Playlist saya". */
function cocokNegara(c) {
  if (!st.negara.size) return true;
  if (c._playlist) return st.negara.has(KODE_PLAYLIST);
  return st.negara.has(c.negara);
}

/** Nilai "Terpopuler": kualitas tertinggi, banyak sumber cadangan, dan punya logo. */
function skor(c) { return kualitasMaks(c) / 100 + jumlahSumber(c) * 2 + (c.logo ? 3 : 0); }

function berfungsi(c) { return jumlahSumber(c) > 0 && !pernahGagal(c.id); }

function judulHalaman() {
  if (modeDaftar) return "Daftar Saya";
  if (st.kategori.size === 1) {
    const k = [...st.kategori][0];
    if (k === "movies") return "Film";
    if (k === "series") return "Serial";
    return namaKategori(k);
  }
  if (st.q.trim()) return `Hasil pencarian “${st.q.trim()}”`;
  return "Semua channel";
}

function sinkronUrl() {
  const p = new URLSearchParams();
  if (modeDaftar) p.set("daftar", "saya");
  if (st.negara.size) p.set("negara", [...st.negara].join(","));
  if (st.kategori.size) p.set("kategori", [...st.kategori].join(","));
  if (st.kualitas.size) p.set("kualitas", [...st.kualitas].join(","));
  if (st.bahasa.size) p.set("bahasa", [...st.bahasa].join(","));
  if (st.q.trim()) p.set("q", st.q.trim());
  if (st.urut !== "populer") p.set("urut", st.urut);
  if (!st.berfungsi) p.set("berfungsi", "0");
  const s = p.toString().replace(/%2C/g, ",");
  try { history.replaceState(null, "", location.pathname + (s ? `?${s}` : "") + location.hash); } catch { /* abaikan */ }
}

/* ================= Data ================= */

async function muatData() {
  const token = ++tokenMuat;
  status = "muat";
  gambarMemuat();
  gambarSaring();
  try {
    if (modeDaftar) {
      dimuat = daftarSaya();
    } else {
      // Ringkasan global (semua negara) + playlist pengguna, supaya ganti kategori/negara instan.
      const [ringkas, pl] = await Promise.all([
        ambilRingkas(),
        ambilNegara(KODE_PLAYLIST).catch(() => ({ channel: [] })),
      ]);
      if (token !== tokenMuat) return;
      const playlist = (pl.channel || []).map((c) => ({ ...c, _playlist: true }));
      dimuat = [...(ringkas.channel || []), ...playlist];
    }
    status = "siap";
  } catch (e) {
    if (token !== tokenMuat) return;
    status = "galat";
    pesanGalat = e?.message || "Terjadi kesalahan saat memuat data.";
  }
  isiPilihNegaraCepat();
  gambarSaring();
  gambarHasil();
}

/* ================= Tab kategori & pilihan negara cepat ================= */

function urutanKategori(peta) {
  const utama = KATEGORI_UTAMA.filter((k) => (peta[k] || 0) > 0);
  const sisa = Object.keys(peta).filter((k) => k !== "undefined" && !utama.includes(k))
    .sort((a, b) => (peta[b] - peta[a]) || namaKategori(a).localeCompare(namaKategori(b), "id"));
  return [...utama, ...sisa, ...(peta.undefined ? ["undefined"] : [])];
}

function gambarTabKategori(dasar) {
  const wadah = $("#tabKategoriDir");
  if (!wadah) return;
  const peta = {};
  for (const c of dasar) {
    const kat = (c.kategori || []).length ? c.kategori : ["undefined"];
    for (const k of kat) peta[k] = (peta[k] || 0) + 1;
  }
  for (const k of st.kategori) if (!(k in peta)) peta[k] = 0;
  const semuaAktif = st.kategori.size === 0;
  const tombol = [`<button type="button" class="chip" data-tab-k="" aria-pressed="${semuaAktif}" title="Semua kategori — ${angka(dasar.length)} channel">Semua</button>`];
  for (const k of urutanKategori(peta)) {
    const aktif = st.kategori.size === 1 && st.kategori.has(k);
    const nama = namaKategori(k);
    tombol.push(`<button type="button" class="chip" data-tab-k="${esc(k)}" aria-pressed="${aktif}" title="${esc(nama)} — ${angka(peta[k] || 0)} channel">${esc(nama)}</button>`);
  }
  wadah.innerHTML = tombol.join("");
}

function isiPilihNegaraCepat() {
  const sel = $("#negaraCepat");
  if (!sel) return;
  const daftar = sumberNegara().map((n) => ({ ...n, label: teksNegara(n.kode) }));
  for (const k of st.negara) if (!daftar.some((n) => n.kode === k)) daftar.push({ kode: k, label: teksNegara(k), jumlah: 0 });
  const atas = daftar.filter((n) => n.kode === KODE_PLAYLIST || n.kode === "ID");
  atas.sort((a, b) => (a.kode === KODE_PLAYLIST ? -1 : b.kode === KODE_PLAYLIST ? 1 : 0));
  const sisa = daftar.filter((n) => n.kode !== KODE_PLAYLIST && n.kode !== "ID")
    .sort((a, b) => a.label.localeCompare(b.label, "id", { sensitivity: "base" }));
  sel.innerHTML = `<option value="">Semua negara</option><option value="__multi" disabled hidden>Beberapa negara dipilih</option>`
    + [...atas, ...sisa].map((n) => `<option value="${esc(n.kode)}">${esc(n.label)}${n.jumlah ? ` (${angka(n.jumlah)})` : ""}</option>`).join("");
  sinkronPilihNegaraCepat();
}

function sinkronPilihNegaraCepat() {
  const sel = $("#negaraCepat");
  if (!sel) return;
  if (!st.negara.size) sel.value = "";
  else if (st.negara.size === 1) sel.value = [...st.negara][0];
  else sel.value = "__multi";
  if (sel.selectedIndex < 0) sel.selectedIndex = 0;
}

/* ================= Rel saring ================= */

function centang(jenis, nilai, label, hitung, cek) {
  return `<label><span><input type="checkbox" class="kotak-centang" data-${jenis}="${esc(nilai)}" ${cek ? "checked" : ""}>${label}</span>
    <span class="hitung angka">${angka(hitung)}<span class="sr"> channel</span></span></label>`;
}

/** Ambil n teratas + semua yang dicentang (urutan tetap mengikuti jumlah). */
function potongDaftar(daftar, terpilih, n, semua) {
  if (semua) return daftar;
  // Seperti desain WEB-03: pilihan yang dicentang tampil paling atas, lalu sisanya menurut jumlah.
  const dipilih = daftar.filter((x) => terpilih.has(x.kode));
  const lain = daftar.filter((x) => !terpilih.has(x.kode));
  return [...dipilih, ...lain.slice(0, Math.max(0, n - dipilih.length))];
}

function sumberNegara() {
  if (modeDaftar) {
    const h = {};
    for (const c of dimuat.filter(bolehTampil)) h[c.negara] = (h[c.negara] || 0) + 1;
    return Object.entries(h).map(([kode, jumlah]) => ({ kode, jumlah })).sort((a, b) => b.jumlah - a.jumlah);
  }
  const pl = playlistSaya();
  const daftar = (indeks?.negara || []).map((n) => ({ kode: n.negara, jumlah: n.jumlah, nama: n.nama }))
    .sort((a, b) => (a.kode === "ID" ? -1 : b.kode === "ID" ? 1 : b.jumlah - a.jumlah));
  if (pl.length) daftar.unshift({ kode: KODE_PLAYLIST, jumlah: pl.reduce((a, p) => a + (p.jumlah || (p.channel || []).length || 0), 0), nama: "Playlist saya" });
  for (const k of st.negara) if (!daftar.some((n) => n.kode === k)) daftar.push({ kode: k, jumlah: 0 });
  return daftar;
}

function gambarNegaraRel() {
  const wadah = $("#daftarNegaraRel");
  const tombolSemua = $("#semuaNegara");
  const semua = sumberNegara();
  const cari = normalTeks($("#cariNegaraRel").value.trim());
  let daftar;
  if (cari) {
    daftar = semua.filter((n) => normalTeks(teksNegara(n.kode)).includes(cari) || normalTeks(n.nama).includes(cari) || normalTeks(n.kode) === cari);
  } else {
    daftar = potongDaftar(semua, st.negara, BATAS.negara, st.terbuka.negara);
  }
  wadah.innerHTML = daftar.map((n) => centang("negara", n.kode,
    `${bendera(n.kode)}<span class="potong">${esc(teksNegara(n.kode))}</span>`, n.jumlah, st.negara.has(n.kode))).join("")
    || `<p class="ringkas">${modeDaftar && !cari ? "Daftar Saya masih kosong." : "Negara tidak ditemukan."}</p>`;
  const jumlahNegara = modeDaftar ? semua.length : (indeks?.totalNegara || semua.length);
  tombolSemua.hidden = !!cari || semua.length <= BATAS.negara;
  tombolSemua.textContent = st.terbuka.negara ? "Tampilkan lebih sedikit" : `Tampilkan semua ${angka(jumlahNegara)} negara`;
  tombolSemua.setAttribute("aria-expanded", String(st.terbuka.negara));
}

function dasarHitung() {
  return dimuat.filter((c) => bolehTampil(c) && (!st.berfungsi || berfungsi(c)) && cocokNegara(c));
}

function gambarGrupHitung(jenis, peta, nama, kosong) {
  const wadah = $(`#daftar${jenis === "kategori" ? "Kategori" : "Bahasa"}`);
  const tombol = $(`#semua${jenis === "kategori" ? "Kategori" : "Bahasa"}`);
  const terpilih = st[jenis];
  for (const k of terpilih) if (!(k in peta)) peta[k] = 0;
  const semua = Object.entries(peta).map(([kode, jumlah]) => ({ kode, jumlah }))
    .sort((a, b) => b.jumlah - a.jumlah || nama(a.kode).localeCompare(nama(b.kode), "id"));
  const daftar = potongDaftar(semua, terpilih, BATAS[jenis], st.terbuka[jenis]);
  wadah.innerHTML = daftar.length
    ? daftar.map((x) => centang(jenis, x.kode, `<span class="potong">${esc(nama(x.kode))}</span>`, x.jumlah, terpilih.has(x.kode))).join("")
    : `<p class="ringkas">${kosong}</p>`;
  tombol.hidden = semua.length <= BATAS[jenis];
  tombol.textContent = st.terbuka[jenis] ? "Tampilkan lebih sedikit"
    : `Tampilkan semua ${angka(semua.length)} ${jenis === "kategori" ? "kategori" : "bahasa"}`;
  tombol.setAttribute("aria-expanded", String(st.terbuka[jenis]));
}

function gambarSaring() {
  gambarNegaraRel();
  const dasar = status === "siap" ? dasarHitung() : [];
  const hk = {}, hb = {};
  for (const c of dasar) {
    const kat = (c.kategori || []).length ? c.kategori : ["undefined"];
    for (const k of kat) hk[k] = (hk[k] || 0) + 1;
    for (const b of c.bahasa || []) hb[b] = (hb[b] || 0) + 1;
  }
  gambarTabKategori(dasar);
  gambarGrupHitung("kategori", hk, namaKategori, status === "muat" ? "Memuat kategori…" : "Belum ada kategori untuk negara yang dipilih.");
  gambarGrupHitung("bahasa", hb, namaBahasa, status === "muat" ? "Memuat bahasa…" : "Bahasa belum tercatat di database untuk negara yang dipilih.");
  $$("#pilKualitas [data-q]").forEach((b) => b.setAttribute("aria-pressed", String(st.kualitas.has(b.dataset.q))));
  $("#saklarBerfungsi").setAttribute("aria-checked", String(st.berfungsi));
  sinkronPilihNegaraCepat();
}

/* ================= Hasil ================= */

function saring() {
  const kata = normalTeks(st.q.trim());
  const urutNegara = st.negara.size ? [...st.negara] : (indeks?.negara || []).map((n) => n.negara);
  const indeksNegara = (kode) => { const i = urutNegara.indexOf(kode); return i < 0 ? 9999 : i; };
  const h = dimuat.filter((c) => bolehTampil(c)
    && cocokNegara(c)
    && (!st.kategori.size || (c.kategori || []).some((k) => st.kategori.has(k)) || (st.kategori.has("undefined") && !(c.kategori || []).length))
    && (!st.kualitas.size || st.kualitas.has(kelasKualitas(c)))
    && (!st.bahasa.size || (c.bahasa || []).some((b) => st.bahasa.has(b)))
    && (!st.berfungsi || berfungsi(c))
    && (!kata || normalTeks(c.nama).includes(kata)
      || (c.kategori || []).some((k) => normalTeks(k).includes(kata) || normalTeks(namaKategori(k)).includes(kata))
      || normalTeks(namaNegara(c.negara, c.negaraNama)).includes(kata)
      || normalTeks(teksNegara(c.negara)).includes(kata)));
  const banding = {
    populer: (a, b) => skor(b) - skor(a) || a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }),
    nomor: (a, b) => (a._playlist ? 1 : 0) - (b._playlist ? 1 : 0) || indeksNegara(a.negara) - indeksNegara(b.negara)
      || (a._no || 1e9) - (b._no || 1e9) || a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }),
    az: (a, b) => a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }),
  }[st.urut];
  return h.sort(banding);
}

function gambarChipAktif(jumlah) {
  const chip = [];
  for (const k of st.negara) chip.push(["negara", k, teksNegara(k)]);
  for (const k of st.kategori) chip.push(["kategori", k, namaKategori(k)]);
  for (const k of st.kualitas) chip.push(["kualitas", k, k]);
  for (const k of st.bahasa) chip.push(["bahasa", k, namaBahasa(k)]);
  if (st.berfungsi) chip.push(["berfungsi", "1", "Hanya yang berfungsi"]);
  if (st.q.trim()) chip.push(["q", "1", `Cari: “${st.q.trim()}”`]);
  $("#chipAktif").innerHTML = chip.map(([j, k, t]) => `
    <span class="chip"><span>${esc(t)}</span>
      <button type="button" class="hapus" data-hapus="${j}" data-nilai="${esc(k)}" aria-label="Hapus saringan ${esc(t)}" title="Hapus saringan">${ikon("close")}</button></span>`).join("");
  $("#jumlahHasil").textContent = status === "siap" ? `${angka(jumlah)} hasil` : "";
}

function gambarMemuat() {
  const kisi = $("#kisiHasil");
  kisi.className = "kisi tiga";
  kisi.setAttribute("aria-busy", "true");
  kisi.innerHTML = kerangkaKartu(6);
  $("#barisHalaman").hidden = true;
  $("#jumlahHasil").textContent = "Memuat channel…";
}

function barisChannel(c) {
  const ada = diDaftar(c.id);
  const kat = (c.kategori || []).map(namaKategori).join(", ") || "Umum";
  const b = el(`
    <div class="kartu-baris" tabindex="0" aria-label="${esc(c.nama)}">
      <span class="ubin-logo">${c.logo ? logoHtml(c, "") : esc(inisial(c.nama))}</span>
      <span class="teks">
        <span class="potong">${esc(c.nama)}</span>
        <span class="potong angka">${esc(teksNegara(c.negara))} · No. ${c._no || "–"} · ${esc(kat)} · ${jumlahSumber(c)} sumber · hingga ${esc(teksKualitas(c))}</span>
      </span>
      <a class="tombol tombol-utama" href="${alamatPutar(c)}" data-aksi="putar">${ikon("play")}<span>Tonton</span></a>
      <button type="button" class="tombol-ikon" data-aksi="daftar" aria-label="${ada ? "Hapus dari Daftar Saya" : "Tambah ke Daftar Saya"}" title="${ada ? "Hapus dari Daftar Saya" : "Tambah ke Daftar Saya"}">${ikon(ada ? "check" : "add")}</button>
    </div>`);
  b.addEventListener("click", (e) => {
    const t = e.target.closest("[data-aksi]");
    if (t?.dataset.aksi === "daftar") {
      const masuk = alihDaftar(c);
      t.innerHTML = ikon(masuk ? "check" : "add");
      t.setAttribute("aria-label", masuk ? "Hapus dari Daftar Saya" : "Tambah ke Daftar Saya");
      t.title = t.getAttribute("aria-label");
      return;
    }
    if (t) return; // tautan Tonton berjalan sendiri
    location.href = alamatPutar(c);
  });
  b.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target === b) location.href = alamatPutar(c); });
  return b;
}

function isiPotongan(wadah, daftar) {
  const frag = document.createDocumentFragment();
  for (const c of daftar) frag.append(st.tampilan === "daftar" ? barisChannel(c) : kartuChannel(c, { gaya: "direktori", bar: "merah" }));
  wadah.append(frag);
}

function gambarKosong(kisi) {
  const daftarKosong = modeDaftar && !dimuat.length;
  const judul = daftarKosong ? "Daftar Saya masih kosong" : "Tidak ada channel yang cocok dengan saringan Anda";
  const pesan = daftarKosong ? "Tekan tombol + pada kartu channel untuk menyimpannya di sini. Daftar Saya disimpan di perangkat ini."
    : st.q.trim() ? `Tidak ada channel yang cocok dengan “${st.q.trim()}” di semua negara. Coba periksa ejaan atau gunakan kata kunci lain.`
    : "Coba kurangi saringan, periksa ejaan kata pencarian, atau pilih negara lain.";
  kisi.innerHTML = `
    <div class="panel" style="grid-column:1/-1;padding:40px 24px;display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center">
      ${ikon(daftarKosong ? "playlist_add" : "search")}
      <h2 class="judul-sub">${esc(judul)}</h2>
      <p class="ringkas" style="max-width:36rem">${esc(pesan)}</p>
      ${daftarKosong
        ? '<a class="tombol tombol-kedua" href="channel.html">Jelajahi channel</a>'
        : `<button type="button" class="tombol tombol-kedua" data-hapus-semua>${ikon("close")}<span>Hapus semua saringan</span></button>`}
    </div>`;
}

function gambarGalat(kisi) {
  kisi.innerHTML = `
    <div class="panel" role="alert" style="grid-column:1/-1;padding:40px 24px;display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center">
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="8" y="12" width="32" height="22" rx="3" stroke="#A1A1AA" stroke-width="2"/><path d="M18 40H30M24 34V40" stroke="#A1A1AA" stroke-width="2" stroke-linecap="round"/><path d="M16 20L32 28M32 20L16 28" stroke="#E50914" stroke-width="2" stroke-linecap="round"/></svg>
      <h2 class="judul-sub">${navigator.onLine ? "Daftar channel gagal dimuat" : "Anda sedang offline"}</h2>
      <p class="ringkas" style="max-width:36rem">${navigator.onLine ? esc(pesanGalat) : "Periksa sambungan internet Anda, lalu coba lagi."}</p>
      <button type="button" class="tombol tombol-kedua" data-coba-lagi>${ikon("refresh")}<span>Coba lagi</span></button>
    </div>`;
}

function nomorHalaman(total, dari, sampai) {
  const n = new Set([1, total]);
  for (let i = dari - 1; i <= sampai + 1; i++) n.add(i);
  if (dari <= 2) { n.add(2); n.add(3); }
  if (sampai >= total - 1) { n.add(total - 1); n.add(total - 2); }
  const urut = [...n].filter((x) => x >= 1 && x <= total).sort((a, b) => a - b);
  const hasil = [];
  urut.forEach((x, i) => {
    const sebelum = urut[i - 1];
    if (i && x - sebelum === 2) hasil.push(sebelum + 1);
    else if (i && x - sebelum > 2) hasil.push("…");
    hasil.push(x);
  });
  return hasil;
}

function gambarPaginasi(jumlah) {
  const total = Math.max(1, Math.ceil(jumlah / PER_HALAMAN));
  const akhir = Math.min(total, st.halaman + st.muatan - 1);
  $("#paginasi").innerHTML = nomorHalaman(total, st.halaman, akhir).map((n) => n === "…"
    ? '<span class="teks2" aria-hidden="true" style="padding:0 8px">…</span>'
    : `<button type="button" class="angka" data-hal="${n}" ${n >= st.halaman && n <= akhir ? 'aria-current="page"' : ""} aria-label="Halaman ${n}">${n}</button>`).join("");
  $("#barisHalaman").hidden = jumlah <= PER_HALAMAN;
  $("#muatLagi").hidden = akhir >= total;
}

function gambarJudul() {
  const judul = judulHalaman();
  $("#judulDir").textContent = judul;
  document.title = `${judul} — Devizcomp`;
}

function gambarHasil() {
  gambarJudul();
  const kisi = $("#kisiHasil");
  if (status === "muat") { gambarChipAktif(0); gambarMemuat(); return; }
  kisi.removeAttribute("aria-busy");
  if (status === "galat") {
    gambarChipAktif(0);
    kisi.className = "kisi tiga";
    gambarGalat(kisi);
    $("#barisHalaman").hidden = true;
    return;
  }
  const hasil = saring();
  hasilTerakhir = hasil;
  const total = Math.max(1, Math.ceil(hasil.length / PER_HALAMAN));
  if (st.halaman > total) { st.halaman = total; st.muatan = 1; }
  gambarChipAktif(hasil.length);
  kisi.className = st.tampilan === "daftar" ? "daftar-baris" : "kisi tiga";
  kisi.innerHTML = "";
  if (!hasil.length) {
    kisi.className = "kisi tiga";
    gambarKosong(kisi);
    $("#barisHalaman").hidden = true;
    return;
  }
  const mulaiDari = (st.halaman - 1) * PER_HALAMAN;
  isiPotongan(kisi, hasil.slice(mulaiDari, mulaiDari + PER_HALAMAN * st.muatan));
  gambarPaginasi(hasil.length);
}

/** "Muat lebih banyak": tambahkan halaman berikutnya di bawah tanpa menggambar ulang yang sudah ada. */
function muatLebih() {
  const kisi = $("#kisiHasil");
  const dari = (st.halaman + st.muatan - 1) * PER_HALAMAN;
  const baru = hasilTerakhir.slice(dari, dari + PER_HALAMAN);
  if (!baru.length) return;
  st.muatan++;
  const pertama = kisi.children.length;
  isiPotongan(kisi, baru);
  gambarPaginasi(hasilTerakhir.length);
  kisi.children[pertama]?.focus({ preventScroll: true });
}

/* ================= Aksi ================= */

function hapusSemua() {
  st.negara.clear(); st.kategori.clear(); st.kualitas.clear(); st.bahasa.clear();
  st.berfungsi = true; st.q = "";
  const input = $("#cariKepala"); if (input) input.value = "";
  $("#saranCari")?.setAttribute("hidden", "");
  const cariNegara = $("#cariNegaraRel"); if (cariNegara) cariNegara.value = "";
  if (negaraPilih()) aturNegaraPilih("");
  ulangHalaman();
  sinkronUrl();
  gambarSaring(); gambarHasil();
}

function ubahNegara() {
  ulangHalaman();
  sinkronUrl();
  gambarSaring(); gambarHasil();
}

function saringBerubah() { ulangHalaman(); sinkronUrl(); gambarSaring(); gambarHasil(); }

/* ================= Mulai ================= */

export async function mulai() {
  // HP: panel Saring dilipat, dibuka lewat satu tombol supaya daftar channel langsung terlihat.
  const rel = $("#relSaring");
  if (rel && !$("#tombolSaringHp")) {
    const b = document.createElement("button");
    b.type = "button"; b.id = "tombolSaringHp"; b.className = "tombol tombol-kedua tombol-saring-hp";
    b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", "relSaring");
    b.innerHTML = `${ikon("tune")}<span>Saring channel</span>`;
    b.addEventListener("click", () => { const buka = rel.classList.toggle("terbuka"); b.setAttribute("aria-expanded", String(buka)); b.querySelector("span").textContent = buka ? "Tutup saringan" : "Saring channel"; });
    rel.before(b);
  }
  gambarJudul();
  // urutan & mode tampilan
  $("#urutan").value = st.urut;
  $("#urutan").addEventListener("change", (e) => { st.urut = e.target.value; ulangHalaman(); sinkronUrl(); gambarHasil(); });
  const gambarMode = () => {
    $("#modeKisi").setAttribute("aria-pressed", String(st.tampilan === "kisi"));
    $("#modeDaftar").setAttribute("aria-pressed", String(st.tampilan === "daftar"));
  };
  gambarMode();
  for (const [id, mode] of [["#modeKisi", "kisi"], ["#modeDaftar", "daftar"]]) {
    $(id).addEventListener("click", () => {
      if (st.tampilan === mode) return;
      st.tampilan = mode; simpan.taruh("tampilanDir", mode); gambarMode();
      if (status === "siap") gambarHasil();
    });
  }

  // tab kategori di atas hasil: ganti kategori dengan satu klik
  $("#tabKategoriDir")?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab-k]");
    if (!b) return;
    const k = b.dataset.tabK;
    st.kategori = new Set(k ? [k] : []);
    saringBerubah();
  });

  // pilihan negara cepat di dekat judul: ikut memperbarui tombol negara di kepala
  $("#negaraCepat")?.addEventListener("change", (e) => {
    const v = e.target.value;
    if (v === "__multi") return;
    if (v !== negaraPilih()) { aturNegaraPilih(v); return; } // listener nusatv:negara di bawah yang menggambar ulang
    st.negara = new Set(v ? [v] : []);
    ubahNegara();
  });

  // grup negara bisa dilipat
  $("#bukaNegara").addEventListener("click", (e) => {
    const b = e.currentTarget;
    const buka = b.getAttribute("aria-expanded") !== "true";
    b.setAttribute("aria-expanded", String(buka));
    $("#isiNegara").hidden = !buka;
    b.querySelector("svg").outerHTML = ikon(buka ? "expand_less" : "expand_more");
  });
  $("#cariNegaraRel").addEventListener("input", gambarNegaraRel);
  $("#cariNegaraRel").addEventListener("keydown", (e) => { if (e.key === "Enter") e.preventDefault(); });
  for (const jenis of ["negara", "kategori", "bahasa"]) {
    const id = { negara: "#semuaNegara", kategori: "#semuaKategori", bahasa: "#semuaBahasa" }[jenis];
    $(id).addEventListener("click", () => {
      st.terbuka[jenis] = !st.terbuka[jenis];
      if (jenis === "negara") gambarNegaraRel(); else gambarSaring();
    });
  }

  // centang negara / kategori / bahasa
  $("#relSaring").addEventListener("change", (e) => {
    const c = e.target;
    if (!(c instanceof HTMLInputElement) || c.type !== "checkbox") return;
    const ubah = (set, v) => (c.checked ? set.add(v) : set.delete(v));
    if (c.dataset.negara) { ubah(st.negara, c.dataset.negara); ubahNegara(); return; }
    if (c.dataset.kategori) ubah(st.kategori, c.dataset.kategori);
    if (c.dataset.bahasa) ubah(st.bahasa, c.dataset.bahasa);
    saringBerubah();
  });
  $("#pilKualitas").addEventListener("click", (e) => {
    const b = e.target.closest("[data-q]");
    if (!b) return;
    const k = b.dataset.q;
    if (st.kualitas.has(k)) st.kualitas.delete(k); else st.kualitas.add(k);
    saringBerubah();
  });
  $("#saklarBerfungsi").addEventListener("click", () => { st.berfungsi = !st.berfungsi; saringBerubah(); });
  $("#hapusSemua").addEventListener("click", hapusSemua);

  // chip saringan aktif
  $("#chipAktif").addEventListener("click", (e) => {
    const b = e.target.closest("[data-hapus]");
    if (!b) return;
    const { hapus, nilai } = b.dataset;
    if (hapus === "negara") { st.negara.delete(nilai); ubahNegara(); return; }
    if (hapus === "kategori") st.kategori.delete(nilai);
    if (hapus === "kualitas") st.kualitas.delete(nilai);
    if (hapus === "bahasa") st.bahasa.delete(nilai);
    if (hapus === "berfungsi") st.berfungsi = false;
    if (hapus === "q") { st.q = ""; const i = $("#cariKepala"); if (i) i.value = ""; $("#saranCari")?.setAttribute("hidden", ""); }
    saringBerubah();
  });

  // kosong / galat
  $("#kisiHasil").addEventListener("click", (e) => {
    if (e.target.closest("[data-hapus-semua]")) hapusSemua();
    else if (e.target.closest("[data-coba-lagi]")) mulaiData();
  });

  // halaman
  $("#paginasi").addEventListener("click", (e) => {
    const b = e.target.closest("[data-hal]");
    if (!b) return;
    st.halaman = +b.dataset.hal; st.muatan = 1;
    gambarHasil();
    $("#hasilDir").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  $("#muatLagi").addEventListener("click", muatLebih);

  // peristiwa dari header / kontrol orang tua
  document.addEventListener("nusatv:negara", (e) => {
    const k = String(e.detail || "");
    st.negara = k ? new Set([k]) : new Set();
    ubahNegara();
  });
  document.addEventListener("nusatv:saring", () => { gambarSaring(); gambarHasil(); });

  // Samakan tombol negara di kepala dengan saringan negara direktori saat halaman dibuka.
  if (st.negara.size === 1) {
    const satu = [...st.negara][0];
    if (satu !== negaraPilih()) aturNegaraPilih(satu);
  } else if (!st.negara.size && negaraPilih()) {
    aturNegaraPilih("");
  }

  sinkronUrl();
  await mulaiData();
}

async function mulaiData() {
  if (!indeks) {
    try {
      indeks = await ambilIndeks();
    } catch (e) {
      indeks = null;
      if (!modeDaftar) {
        $("#ringkasDir").textContent = "Ringkasan database belum bisa dimuat";
        status = "galat";
        pesanGalat = e?.message || "Database channel tidak bisa dibuka.";
        gambarSaring(); gambarHasil();
        return;
      }
    }
  }
  if (modeDaftar) {
    const d = daftarSaya();
    const negara = new Set(d.map((c) => c.negara)).size;
    $("#ringkasDir").textContent = `${angka(d.length)} channel tersimpan dari ${angka(negara)} negara`;
  } else if (indeks) {
    $("#ringkasDir").textContent = `${angka(indeks.totalChannel)} channel dari ${angka(indeks.totalNegara)} negara · pilih kategori atau saring negara`;
  }
  await muatData();
}
