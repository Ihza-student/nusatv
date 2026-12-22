// Beranda: hero siaran pilihan, chip kategori yang bisa diganti, saringan negara,
// dan baris karosel (desain WEB-01). Semua channel berasal dari ringkasan global
// supaya berpindah kategori / negara berjalan instan tanpa memuat ulang berkas.

import {
  $, $$, el, esc, ikon, ambilIndeks, ambilNegara, ambilRingkas, negaraPilih, aturNegaraPilih, namaNegara, namaKategori,
  bolehTampil, riwayat, daftarSaya, playlistSaya, kartuChannel, kerangkaKartu, bendera, angka, teksKualitas, kualitasMaks, jumlahSumber,
  hue, progresJam, jam, waktuLalu, alihDaftar, diDaftar, tampilkanInfo, alamatPutar, logoHtml, KODE_PLAYLIST,
} from "./inti.js";

// Urutan kategori yang tampil lebih dulu; sisanya mengikuti jumlah channel.
const KATEGORI_UTAMA = [
  "news", "sports", "movies", "series", "kids", "music", "documentary", "entertainment", "religious",
  "education", "lifestyle", "cooking", "culture", "business", "travel", "science", "auto", "comedy",
  "animation", "family", "classic", "outdoor", "relax", "weather", "shop", "legislative", "public", "interactive",
];
const NEGARA_UNGGULAN = ["ID", "US", "UK", "JP"];
const KATEGORI_SEMBUNYI = []; // semua kategori (termasuk Film) tampil di Beranda
const KATEGORI_SEMUA = "semua";

let kategori = KATEGORI_SEMUA;
let data = [];
let indeks = null;
let tokenMuat = 0;

/** Nilai unggulan: kualitas tertinggi, banyak sumber cadangan, dan punya logo. */
function skor(c) { return kualitasMaks(c) / 100 + jumlahSumber(c) * 2 + (c.logo ? 3 : 0) + ((c.kategori || []).includes("news") ? 1 : 0); }

function kategoriChannel(c) { return (c.kategori || []).length ? c.kategori : ["undefined"]; }
function labelKategori(k) { return k === KATEGORI_SEMUA ? "Semua kategori" : namaKategori(k); }

/** Cocok dengan negara yang sedang dipilih di tombol negara / pilihan negara Beranda. */
function cocokWilayah(c) {
  const n = negaraPilih();
  if (!n) return true;
  if (n === KODE_PLAYLIST) return !!c._playlist;
  return !c._playlist && c.negara === n;
}

function cocokKategori(c, k = kategori) {
  if (k === KATEGORI_SEMUA) return true;
  const kat = c.kategori || [];
  return kat.length ? kat.includes(k) : k === "undefined";
}

function semuaMentah() { return data.filter((c) => bolehTampil(c) && cocokWilayah(c)); }

function tautanDirektori(tambahan = {}) {
  const p = new URLSearchParams();
  const n = negaraPilih();
  if (n) p.set("negara", n);
  if (tambahan.kategori) p.set("kategori", tambahan.kategori);
  if (tambahan.q) p.set("q", tambahan.q);
  const s = p.toString().replace(/%2C/g, ",");
  return `channel.html${s ? `?${s}` : ""}`;
}

function namaWilayah() {
  const n = negaraPilih();
  return n ? namaNegara(n) : "semua negara";
}

/* ================= Chip kategori + pilihan negara ================= */

function urutanKategori(peta) {
  for (const k of KATEGORI_SEMBUNYI) delete peta[k]; // Film & Serial disembunyikan (cukup channel TV & aplikasi)
  const utama = KATEGORI_UTAMA.filter((k) => (peta[k] || 0) > 0);
  const sisa = Object.keys(peta).filter((k) => k !== "undefined" && !utama.includes(k))
    .sort((a, b) => (peta[b] - peta[a]) || namaKategori(a).localeCompare(namaKategori(b), "id"));
  return [...utama, ...sisa, ...(peta.undefined ? ["undefined"] : [])];
}

function gambarChip() {
  const chip = $("#chipKategori");
  if (!chip) return;
  const dasar = semuaMentah();
  const peta = {};
  for (const c of dasar) for (const k of kategoriChannel(c)) peta[k] = (peta[k] || 0) + 1;
  if (kategori !== KATEGORI_SEMUA && !(kategori in peta)) peta[kategori] = 0;
  const daftar = [[KATEGORI_SEMUA, "Semua", dasar.length], ...urutanKategori(peta).map((k) => [k, namaKategori(k), peta[k] || 0])];
  chip.innerHTML = daftar.map(([k, t, n]) => `<button type="button" class="chip" aria-pressed="${k === kategori}" data-k="${esc(k)}" title="${esc(t)} — ${angka(n)} channel">${esc(t)}</button>`).join("");
  const jumlah = dasar.filter((c) => cocokKategori(c)).length;
  const ringkas = $("#ringkasJelajah");
  if (ringkas) ringkas.textContent = `${labelKategori(kategori)} · ${namaWilayah()} · ${angka(jumlah)} channel`;
}

function isiPilihNegara() {
  const pilih = $("#negaraBeranda");
  if (!pilih || !indeks) return;
  const daftar = [
    ...(playlistSaya().length ? [{ negara: KODE_PLAYLIST, nama: "Playlist saya", jumlah: playlistSaya().reduce((a, p) => a + (p.jumlah || (p.channel || []).length || 0), 0) }] : []),
    ...(indeks.negara || []),
  ].map((n) => ({ ...n, label: n.negara === KODE_PLAYLIST ? "Playlist saya" : namaNegara(n.negara, n.nama) }));
  const atas = daftar.filter((n) => n.negara === "ID" || n.negara === KODE_PLAYLIST);
  atas.sort((a, b) => (a.negara === KODE_PLAYLIST ? -1 : b.negara === KODE_PLAYLIST ? 1 : 0));
  const sisa = daftar.filter((n) => n.negara !== "ID" && n.negara !== KODE_PLAYLIST)
    .sort((a, b) => a.label.localeCompare(b.label, "id", { sensitivity: "base" }));
  pilih.innerHTML = `<option value="">Semua negara (${angka(indeks.totalChannel || 0)} channel)</option>`
    + [...atas, ...sisa].map((n) => `<option value="${esc(n.negara)}">${esc(n.label)}${n.jumlah ? ` (${angka(n.jumlah)})` : ""}</option>`).join("");
  const aktif = negaraPilih();
  pilih.value = [...pilih.options].some((o) => o.value === aktif) ? aktif : "";
}

/* ================= Hero & baris ================= */

function gambarHero(ch) {
  const hero = $("#hero");
  if (!ch) {
    const pesan = kategori !== KATEGORI_SEMUA
      ? `Belum ada channel ${esc(labelKategori(kategori).toLowerCase())} di ${esc(namaWilayah())}. Coba pilih kategori “Semua” atau ganti negara.`
      : "Pilih negara lain dari tombol negara di bagian atas, atau ubah pengaturan kontrol orang tua.";
    hero.innerHTML = `<div class="hero-latar"></div><div class="hero-tirai"></div>
      <div class="hero-isi"><h1>Belum ada channel untuk ditampilkan</h1>
      <p class="hero-desk">${pesan}</p></div>`;
    return;
  }
  const kat = (ch.kategori || []).map(namaKategori);
  const ada = diDaftar(ch.id);
  hero.style.setProperty("--hue", hue(ch.id));
  hero.innerHTML = `
    <div class="hero-latar"></div>
    <div class="hero-logo" aria-hidden="true">${ch.logo ? logoHtml(ch, "") : `<span class="inisial-besar">${esc(ch.nama.slice(0, 2).toUpperCase())}</span>`}</div>
    <div class="hero-tirai"></div>
    <div class="hero-tirai-bawah"></div>
    <div class="hero-isi">
      <div class="hero-label">
        <span class="chip-kanal">${bendera(ch.negara)}${esc(namaNegara(ch.negara, ch.negaraNama))}${kat.length ? ` · ${esc(kat[0])}` : ""}</span>
        <span class="pil-langsung"><span class="titik kedip" aria-hidden="true"></span>LANGSUNG</span>
      </div>
      <h1>${esc(ch.nama)}</h1>
      <p class="hero-desk">Siaran langsung 24 jam · gambar hingga ${esc(teksKualitas(ch))}</p>
      <div class="baris-aksi">
        <a class="tombol tombol-utama" href="${alamatPutar(ch)}">${ikon("play")}<span>Tonton sekarang</span></a>
        <button type="button" class="tombol tombol-kedua" id="heroDaftar">${ikon(ada ? "check" : "add")}<span>${ada ? "Ada di Daftar Saya" : "Tambah ke Daftar Saya"}</span></button>
      </div>
    </div>`;
  $("#heroDaftar").addEventListener("click", (e) => {
    const masuk = alihDaftar(ch);
    e.currentTarget.innerHTML = `${ikon(masuk ? "check" : "add")}<span>${masuk ? "Ada di Daftar Saya" : "Tambah ke Daftar Saya"}</span>`;
  });
}

function barisKarosel(judul, daftar, opsi = {}) {
  const id = "rel" + Math.random().toString(36).slice(2, 8);
  const s = el(`
    <section class="baris" aria-labelledby="${id}j">
      <div class="baris-kepala">
        <h2 id="${id}j">${esc(judul)}</h2>
        ${opsi.semua ? `<a class="lihat-semua" href="${esc(opsi.semua)}"><span>Lihat semua</span>${ikon("chevron_right")}</a>` : ""}
      </div>
      <div class="karosel">
        <button type="button" class="geser kiri" aria-label="Geser ${esc(judul)} ke kiri">${ikon("chevron_left")}</button>
        <button type="button" class="geser kanan" aria-label="Geser ${esc(judul)} ke kanan">${ikon("chevron_right")}</button>
        <div class="rel" id="${id}"></div>
      </div>
    </section>`);
  const rel = $(".rel", s);
  if (!daftar.length) {
    $(".karosel", s).replaceWith(el(`<p class="kosong-baris">${esc(opsi.kosong || "Belum ada channel di sini.")}</p>`));
    return s;
  }
  for (const c of daftar) rel.append(kartuChannel(c, opsi.kartu?.(c) || {}));
  const kiri = $(".geser.kiri", s), kanan = $(".geser.kanan", s);
  const perbarui = () => {
    kiri.disabled = rel.scrollLeft <= 4;
    kanan.disabled = rel.scrollLeft + rel.clientWidth >= rel.scrollWidth - 4;
  };
  kiri.addEventListener("click", () => rel.scrollBy({ left: -rel.clientWidth, behavior: "smooth" }));
  kanan.addEventListener("click", () => rel.scrollBy({ left: rel.clientWidth, behavior: "smooth" }));
  rel.addEventListener("scroll", perbarui, { passive: true });
  requestAnimationFrame(perbarui);
  window.addEventListener("resize", perbarui);
  return s;
}

function barisNegara() {
  const daftar = [];
  const semua = indeks?.negara || [];
  for (const k of NEGARA_UNGGULAN) { const n = semua.find((x) => x.negara === k); if (n) daftar.push(n); }
  for (const n of semua) if (daftar.length < 4 && !daftar.includes(n)) daftar.push(n);
  return el(`
    <section class="baris" aria-labelledby="judulNegara">
      <div class="baris-kepala"><h2 id="judulNegara">Channel per negara</h2>
        <a class="lihat-semua" href="channel.html"><span>Lihat semua</span>${ikon("chevron_right")}</a></div>
      <div class="kisi empat">
        ${daftar.map((n) => `
          <a class="kartu-negara" href="channel.html?negara=${esc(n.negara)}">
            <div class="atas">${bendera(n.negara, true)}${ikon("arrow_forward")}</div>
            <div style="display:flex;flex-direction:column;gap:14px">
              <h3 class="potong">${esc(namaNegara(n.negara, n.nama))}</h3>
              <p class="angka">${angka(n.jumlah)} channel</p>
            </div>
          </a>`).join("")}
      </div>
    </section>`);
}

function gambarBaris() {
  gambarChip();
  const wadah = $("#baris");
  wadah.innerHTML = "";
  const negara = negaraPilih();
  const namaN = namaWilayah();
  const dasar = semuaMentah();
  const pakai = dasar.filter((c) => cocokKategori(c));
  const urutSkor = [...pakai].sort((a, b) => skor(b) - skor(a) || a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));
  // Tanpa negara pilihan: utamakan channel Indonesia di banner atas.
  const unggulan = (!negara && urutSkor.find((c) => c.negara === "ID")) || urutSkor[0];
  gambarHero(unggulan);

  const lanjut = riwayat().filter((c) => bolehTampil(c) && cocokWilayah(c) && cocokKategori(c));
  if (lanjut.length) {
    wadah.append(barisKarosel("Lanjutkan menonton", lanjut.slice(0, 12), {
      kartu: (c) => ({ bar: "merah", meta: `${namaNegara(c.negara, c.negaraNama)} · ditonton ${waktuLalu(c.waktu)}` }),
    }));
  } else {
    const pilihan = urutSkor.filter((c) => c !== unggulan && c.logo).slice(0, 8);
    if (pilihan.length) {
      wadah.append(barisKarosel("Pilihan untuk Anda", pilihan, {
        semua: tautanDirektori({ kategori: kategori === KATEGORI_SEMUA ? "" : kategori }),
        kartu: (c) => ({ bar: "merah", meta: `${namaNegara(c.negara, c.negaraNama)} · ${(c.kategori || []).map(namaKategori)[0] || "Umum"}` }),
      }));
    }
  }

  const saya = daftarSaya().filter((c) => bolehTampil(c) && cocokWilayah(c) && cocokKategori(c));
  if (saya.length) wadah.append(barisKarosel("Daftar Saya", saya.slice(0, 12), { semua: "channel.html?daftar=saya" }));

  if (kategori === KATEGORI_SEMUA) {
    if (pakai.length) {
      wadah.append(barisKarosel("Populer sekarang", urutSkor.filter((c) => c !== unggulan).slice(0, 12), {
        semua: tautanDirektori(),
        kartu: (c) => ({ meta: `${(c.kategori || []).map(namaKategori)[0] || "Umum"} · ${jumlahSumber(c)} sumber · ${teksKualitas(c)}` }),
      }));
      wadah.append(barisNegara());
      // Baris per kategori: urut jumlah terbanyak di negara yang sedang dipilih.
      const hitung = {};
      for (const c of dasar) for (const k of kategoriChannel(c)) hitung[k] = (hitung[k] || 0) + 1;
      const kategoriBaris = urutanKategori(hitung).slice(0, 4);
      for (const k of kategoriBaris) {
        const isi = [...dasar.filter((c) => cocokKategori(c, k))].sort((a, b) => skor(b) - skor(a) || a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));
        if (!isi.length) continue;
        const judul = namaKategori(k);
        wadah.append(barisKarosel(judul, isi.slice(0, 12), {
          semua: tautanDirektori({ kategori: k }),
          kartu: (c) => ({ meta: `${namaNegara(c.negara, c.negaraNama)} · ${teksKualitas(c)}` }),
        }));
      }
    } else {
      wadah.append(barisNegara());
    }
  } else {
    const judul = labelKategori(kategori);
    const judulBaris = negara ? `${judul} di ${namaN}` : `${judul} dari semua negara`;
    wadah.append(barisKarosel(judulBaris, urutSkor.slice(0, 24), {
      semua: tautanDirektori({ kategori }),
      kosong: `Belum ada channel ${judul.toLowerCase()} di ${namaN}. Coba ganti negara atau pilih kategori lain.`,
      kartu: (c) => ({ meta: `${namaNegara(c.negara, c.negaraNama)} · ${jumlahSumber(c)} sumber · ${teksKualitas(c)}` }),
    }));
    // Kategori lain supaya mudah berganti kategori tanpa kembali ke atas.
    const hitung = {};
    for (const c of dasar) for (const k of kategoriChannel(c)) if (k !== kategori) hitung[k] = (hitung[k] || 0) + 1;
    for (const k of urutanKategori(hitung).slice(0, 4)) {
      const isi = [...dasar.filter((c) => cocokKategori(c, k))].sort((a, b) => skor(b) - skor(a) || a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));
      if (!isi.length) continue;
      const t = namaKategori(k);
      wadah.append(barisKarosel(t, isi.slice(0, 12), {
        semua: tautanDirektori({ kategori: k }),
        kartu: (c) => ({ meta: `${namaNegara(c.negara, c.negaraNama)} · ${teksKualitas(c)}` }),
      }));
    }
    wadah.append(barisNegara());
  }
}

function gambarGalat(pesan) {
  $("#hero").innerHTML = `<div class="hero-latar"></div><div class="hero-tirai"></div>`;
  $("#baris").innerHTML = `
    <div class="panel" style="padding:32px;display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center">
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="8" y="12" width="32" height="22" rx="3" stroke="#A1A1AA" stroke-width="2"/><path d="M18 40H30M24 34V40" stroke="#A1A1AA" stroke-width="2" stroke-linecap="round"/><path d="M16 20L32 28M32 20L16 28" stroke="#E50914" stroke-width="2" stroke-linecap="round"/></svg>
      <h2 class="judul-sub">${navigator.onLine ? "Daftar channel gagal dimuat" : "Anda sedang offline"}</h2>
      <p class="ringkas">${esc(pesan)}</p>
      <button type="button" class="tombol tombol-kedua" id="cobaLagi">${ikon("refresh")}<span>Coba lagi</span></button>
    </div>`;
  $("#cobaLagi").addEventListener("click", muat);
}

async function muat() {
  const token = ++tokenMuat;
  if (!data.length) {
    $("#baris").innerHTML = `<section class="baris"><div class="baris-kepala"><h2>Memuat channel Anda…</h2></div><div class="kisi empat">${kerangkaKartu(4)}</div></section>`;
  }
  try {
    const pilihan = negaraPilih();
    const sumber = pilihan === KODE_PLAYLIST
      ? ambilNegara(KODE_PLAYLIST).then((d) => ({ channel: (d.channel || []).map((c) => ({ ...c, _playlist: true })) }))
      : ambilRingkas();
    const [idx, hasil] = await Promise.all([ambilIndeks(), sumber]);
    if (token !== tokenMuat) return;
    indeks = idx;
    data = hasil.channel || [];
    isiPilihNegara();
    gambarBaris();
  } catch (e) {
    if (token !== tokenMuat) return;
    gambarGalat(e?.message || "Database channel belum bisa dibuka.");
  }
}

export async function mulai() {
  const q = new URLSearchParams(location.search);
  const k = (q.get("kategori") || "").trim().toLowerCase();
  if (k && !KATEGORI_SEMBUNYI.includes(k)) kategori = k;
  const nq = (q.get("negara") || "").trim().toUpperCase();
  if (nq) aturNegaraPilih(nq);

  const chip = $("#chipKategori");
  chip.addEventListener("click", (e) => {
    const b = e.target.closest("[data-k]");
    if (!b || b.dataset.k === kategori) return;
    kategori = b.dataset.k;
    $$(".chip", chip).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    try {
      const u = new URL(location.href);
      if (kategori === KATEGORI_SEMUA) u.searchParams.delete("kategori"); else u.searchParams.set("kategori", kategori);
      history.replaceState(null, "", u);
    } catch { /* abaikan */ }
    if (indeks || data.length) gambarBaris();
  });

  const pilih = $("#negaraBeranda");
  pilih?.addEventListener("change", () => aturNegaraPilih(pilih.value));
  document.addEventListener("nusatv:negara", () => {
    if (pilih) pilih.value = negaraPilih();
    muat();
  });
  document.addEventListener("nusatv:saring", () => { if (indeks || data.length) gambarBaris(); });
  await muat();
}
