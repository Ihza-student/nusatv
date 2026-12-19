// Beranda: hero siaran pilihan, chip kategori, dan baris karosel (desain WEB-01).

import {
  $, $$, el, esc, ikon, ambilIndeks, ambilNegara, negaraAktif, namaNegara, namaKategori, bolehTampil, riwayat, daftarSaya,
  kartuChannel, kerangkaKartu, bendera, angka, teksKualitas, kualitasMaks, jumlahSumber, hue, progresJam, jam, waktuLalu,
  alihDaftar, diDaftar, tampilkanInfo, alamatPutar, logoHtml, simpan, KODE_PLAYLIST,
} from "./inti.js";

const CHIP = [["semua", "Semua"], ["news", "Berita"], ["sports", "Olahraga"], ["movies", "Film"], ["kids", "Anak"], ["music", "Musik"], ["documentary", "Dokumenter"]];
const NEGARA_UNGGULAN = ["ID", "US", "UK", "JP"];

let kategori = "semua";
let data = null;
let indeks = null;

/** Nilai unggulan: kualitas tertinggi, banyak sumber cadangan, dan punya logo. */
function skor(c) { return kualitasMaks(c) / 100 + jumlahSumber(c) * 2 + (c.logo ? 3 : 0) + ((c.kategori || []).includes("news") ? 1 : 0); }

function cocokKategori(c) { return kategori === "semua" || (c.kategori || []).includes(kategori); }

function gambarHero(ch, negara) {
  const hero = $("#hero");
  if (!ch) {
    hero.innerHTML = `<div class="hero-latar"></div><div class="hero-tirai"></div>
      <div class="hero-isi"><h1>Belum ada channel untuk ditampilkan</h1>
      <p class="hero-desk">Pilih negara lain dari tombol negara di bagian atas, atau ubah pengaturan kontrol orang tua.</p></div>`;
    return;
  }
  const sekarang = new Date();
  const mulai = new Date(sekarang); mulai.setMinutes(0, 0, 0);
  const akhir = new Date(mulai.getTime() + 3600000);
  const sisa = Math.round((akhir - sekarang) / 60000);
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
      <div class="hero-jadwal">
        <p class="angka">${jam(mulai)} - ${jam(akhir)} · sisa ${sisa} menit di jam ini · hingga ${esc(teksKualitas(ch))}</p>
        <div class="bilah-tipis" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(progresJam())}" aria-label="Jam berjalan: sisa ${sisa} menit">
          <div style="width:${progresJam().toFixed(1)}%"></div></div>
      </div>
      <p class="hero-desk">Channel ${esc((kat.join(", ") || "umum").toLowerCase())} dari ${esc(namaNegara(ch.negara, ch.negaraNama))}, siaran langsung 24 jam.
        Tersedia ${jumlahSumber(ch)} sumber siaran — kalau satu gagal, NUSA TV otomatis pindah ke sumber berikutnya.</p>
      <div class="baris-aksi">
        <a class="tombol tombol-utama" href="${alamatPutar(ch)}">${ikon("play")}<span>Tonton sekarang</span></a>
        <button type="button" class="tombol tombol-kedua" id="heroDaftar">${ikon(ada ? "check" : "add")}<span>${ada ? "Ada di Daftar Saya" : "Tambah ke Daftar Saya"}</span></button>
        <button type="button" class="tombol tombol-hantu" id="heroInfo">${ikon("info")}<span>Info lengkap</span></button>
      </div>
    </div>`;
  $("#heroDaftar").addEventListener("click", (e) => {
    const masuk = alihDaftar(ch);
    e.currentTarget.innerHTML = `${ikon(masuk ? "check" : "add")}<span>${masuk ? "Ada di Daftar Saya" : "Tambah ke Daftar Saya"}</span>`;
  });
  $("#heroInfo").addEventListener("click", () => tampilkanInfo(ch));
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
  const s = el(`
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
  return s;
}

function gambarBaris() {
  const wadah = $("#baris");
  wadah.innerHTML = "";
  const negara = negaraAktif();
  const namaN = namaNegara(negara);
  const semua = (data?.channel || []).filter(bolehTampil);
  const pakai = semua.filter(cocokKategori);
  const urutSkor = [...pakai].sort((a, b) => skor(b) - skor(a));
  const unggulan = urutSkor[0];
  gambarHero(unggulan, negara);

  const lanjut = riwayat().filter(bolehTampil).filter(cocokKategori);
  if (lanjut.length) {
    wadah.append(barisKarosel("Lanjutkan menonton", lanjut.slice(0, 12), {
      kartu: (c) => ({ bar: "merah", meta: `${namaNegara(c.negara, c.negaraNama)} · ditonton ${waktuLalu(c.waktu)}` }),
    }));
  } else {
    wadah.append(barisKarosel("Pilihan untuk Anda", urutSkor.filter((c) => c !== unggulan && c.logo).slice(0, 8), {
      semua: `channel.html?negara=${negara}`,
      kosong: "Belum ada pilihan. Tonton satu channel dan riwayatnya akan muncul di sini.",
      kartu: (c) => ({ bar: "merah", meta: `${namaNegara(c.negara, c.negaraNama)} · ${(c.kategori || []).map(namaKategori)[0] || "Umum"}` }),
    }));
  }

  const saya = daftarSaya().filter(bolehTampil).filter(cocokKategori);
  if (saya.length) wadah.append(barisKarosel("Daftar Saya", saya.slice(0, 12), { semua: "channel.html?daftar=saya" }));

  if (kategori === "semua") {
    wadah.append(barisKarosel("Populer sekarang", urutSkor.filter((c) => c !== unggulan).slice(0, 12), {
      semua: `channel.html?negara=${negara}`,
      kartu: (c) => ({ meta: `${(c.kategori || []).map(namaKategori)[0] || "Umum"} · ${jumlahSumber(c)} sumber · ${teksKualitas(c)}` }),
    }));
    wadah.append(barisNegara());
    for (const [k, judul] of [["sports", "Olahraga"], ["news", "Berita"], ["kids", "Anak"]]) {
      const isi = urutSkor.filter((c) => (c.kategori || []).includes(k));
      if (k === "kids" && !isi.length) continue;
      wadah.append(barisKarosel(judul, isi.slice(0, 12), {
        semua: `channel.html?negara=${negara}&kategori=${k}`,
        kosong: `Belum ada channel ${judul.toLowerCase()} di ${namaN}. Pilih negara lain dari tombol negara di bagian atas.`,
        kartu: (c) => ({ meta: `${namaNegara(c.negara, c.negaraNama)} · ${teksKualitas(c)}` }),
      }));
    }
  } else {
    const judul = CHIP.find((x) => x[0] === kategori)[1];
    wadah.append(barisKarosel(`${judul} di ${namaN}`, urutSkor.slice(0, 24), {
      semua: `channel.html?negara=${negara}&kategori=${kategori}`,
      kosong: `Belum ada channel ${judul.toLowerCase()} di ${namaN}. Pilih negara lain dari tombol negara di bagian atas.`,
    }));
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
  $("#baris").innerHTML = `<section class="baris"><div class="baris-kepala"><h2>Memuat channel Anda…</h2></div><div class="kisi empat">${kerangkaKartu(4)}</div></section>`;
  try {
    [indeks, data] = await Promise.all([ambilIndeks(), ambilNegara(negaraAktif())]);
    gambarBaris();
  } catch (e) {
    if (negaraAktif() !== "ID" && negaraAktif() !== KODE_PLAYLIST) { simpan.taruh("negara", "ID"); }
    gambarGalat(e.message);
  }
}

export async function mulai() {
  const chip = $("#chipKategori");
  chip.innerHTML = CHIP.map(([k, t]) => `<button type="button" class="chip" aria-pressed="${k === kategori}" data-k="${k}">${t}</button>`).join("");
  chip.addEventListener("click", (e) => {
    const b = e.target.closest("[data-k]");
    if (!b) return;
    kategori = b.dataset.k;
    $$(".chip", chip).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    if (data) gambarBaris();
  });
  document.addEventListener("nusatv:negara", muat);
  document.addEventListener("nusatv:saring", () => data && gambarBaris());
  await muat();
}
