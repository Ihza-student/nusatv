// TV Langsung: pemutar besar + panduan channel (desain WEB-02).
// Semua data channel dibaca dari database JSON lewat inti.js. Tidak ada jadwal acara (EPG) asli,
// jadi panduan menampilkan satu blok "Siaran langsung" per channel secara jujur.

import {
  $, $$, el, esc, ikon, toast, simpan, ambilIndeks, ambilNegara, negaraAktif, namaNegara, namaKategori, namaBahasa,
  bolehTampil, terkunci, mintaPin, catatRiwayat, catatGagal, pernahGagal, bendera, angka, teksKualitas, kualitasMaks,
  jumlahSumber, hue, jam, dua, jendelaWaktu, inisial, alihDaftar, diDaftar, logoHtml, playlistSaya, KODE_PLAYLIST,
} from "./inti.js";
import { Pemutar } from "./pemutar.js";

export const opsiKepala = {};

const PER_HALAMAN = 30;
const DIAM_MS = 3000;

let pemutar = null;
let kanal = null;            // channel yang sedang diputar / dipilih
let pindahKarena = null;     // alasan sumber sebelumnya gagal (saat pindah otomatis)
let gagalTerakhir = null;
let kodePanduan = null;      // negara yang tampil di panduan
let semuaPanduan = [];       // channel negara panduan yang boleh tampil
let hasilPanduan = [];       // setelah saring genre & cari
let tampil = PER_HALAMAN;
let hariKe = 0;
let mulaiJendela = 0;
let urlAwal = null;

const video = () => $("#video");
const katUtama = (c) => namaKategori((c.kategori || [])[0]);
const katSemua = (c) => (c.kategori || []).map(namaKategori).join(", ") || "Umum";

/* ======================= Status di atas video ======================= */

const GAGAL = {
  jaringan: { ikon: "warning", warna: "var(--warning)", judul: "Siaran tidak bisa dimuat",
    desk: "Sumber siaran tidak menjawab. Mungkin sedang tidak mengudara atau jaringan Anda lambat." },
  waktu: { ikon: "warning", warna: "var(--warning)", judul: "Siaran terlalu lama dimuat",
    desk: "Sumber tidak mengirim gambar dalam 12 detik. Jaringan mungkin sedang lambat." },
  diacak: { ikon: "lock", warna: "var(--warning)", judul: "Siaran ini diacak / butuh izin",
    desk: "Penyiar membatasi siaran ini (diacak atau hanya untuk wilayah tertentu), jadi belum bisa diputar di sini." },
  format: { ikon: "info", warna: "var(--live)", judul: "Format siaran tidak didukung browser",
    desk: "Channel ini memakai format yang tidak bisa dibuka browser. Coba sumber lain atau aplikasi NUSA TV di Windows/Android." },
  offline: { ikon: "globe", warna: "var(--teks2)", judul: "Anda sedang offline",
    desk: "Periksa Wi-Fi atau data seluler. Siaran akan dicoba lagi otomatis saat koneksi kembali." },
  kosong: { ikon: "info", warna: "var(--teks2)", judul: "Channel ini belum punya sumber siaran",
    desk: "Database belum punya alamat siaran untuk channel ini. Silakan pilih channel lain." },
};
const ALASAN_SINGKAT = {
  jaringan: "tidak menjawab", waktu: "terlalu lama", diacak: "diacak / butuh izin", format: "formatnya tidak didukung",
  offline: "terputus", kosong: "kosong",
};

function kartuStatus({ ikonNama, warna = "var(--teks2)", judul, desk, tombol = [] }) {
  return `<div class="kartu-status" role="alert">
    <div class="lingkar" style="color:${warna}">${ikon(ikonNama)}</div>
    <h2>${esc(judul)}</h2>
    ${desk ? `<p>${esc(desk)}</p>` : ""}
    ${tombol.length ? `<div class="baris-aksi">${tombol.map(([aksi, teks, jenis, ik]) =>
      `<button type="button" class="tombol ${jenis || "tombol-kedua"}" data-st="${aksi}">${ik ? ikon(ik) : ""}<span>${esc(teks)}</span></button>`).join("")}</div>` : ""}
  </div>`;
}

function pesanMemuat(judul, sub = "") {
  return `<div class="pesan-memuat"><div class="pemutar-putar" aria-hidden="true"></div>
    <span>${esc(judul)}</span>${sub ? `<span class="teks2 angka">${esc(sub)}</span>` : ""}</div>`;
}

function tampilkanVideo(ya) {
  video().style.opacity = ya ? "1" : "0";
  $("#latar").hidden = !!ya;
}

function aturStatus(jenis, info = {}) {
  const st = $("#statusPemutar");
  const ke = (info.ke || 0) + 1;
  const jumlah = info.jumlah || 0;
  if (jenis === "memuat") {
    tampilkanVideo(false);
    st.innerHTML = pindahKarena
      ? pesanMemuat(`Pindah ke sumber ${ke} dari ${jumlah}…`, `Sumber ${ke - 1} ${ALASAN_SINGKAT[pindahKarena] || "gagal"}`)
      : pesanMemuat("Memuat siaran…", jumlah > 1 ? `Sumber ${ke} dari ${jumlah}` : "");
    perbaruiInfo();
  } else if (jenis === "sinyal") {
    // Pemberitahuan kecil, paling sering sekali per 20 detik, tanpa menutupi gambar.
    const kini = Date.now();
    if (!aturStatus.terakhir || kini - aturStatus.terakhir > 20000) { aturStatus.terakhir = kini; toast(info.pesan || "Sinyal lemah"); }
  } else if (jenis === "pindah") {
    pindahKarena = info.alasan || "jaringan";
  } else if (jenis === "main") {
    pindahKarena = null; gagalTerakhir = null;
    st.innerHTML = "";
    tampilkanVideo(true);
    if (kanal) { catatRiwayat(kanal); catatGagal(kanal.id, false); }
    perbaruiInfo();
    bangunkan();
  } else if (jenis === "jeda") {
    // Browser menahan putar otomatis (biasanya karena suara).
    tampilkanVideo(true);
    st.innerHTML = kartuStatus({ ikonNama: "play", warna: "var(--teks)", judul: "Siaran siap diputar",
      desk: "Browser menahan putar otomatis. Tekan Putar sekarang untuk mulai menonton.",
      tombol: [["putar", "Putar sekarang", "tombol-utama", "play"], ["bisu", "Putar tanpa suara", "tombol-kedua", "volume_off"]] });
  } else if (jenis === "gagal") {
    pindahKarena = null;
    gagalTerakhir = info.alasan;
    tampilkanVideo(false);
    const t = GAGAL[info.alasan] || GAGAL.jaringan;
    let desk = t.desk;
    if (info.adaLagi) desk += ` Sumber ${ke} dari ${jumlah} gagal; pindah otomatis sedang dimatikan di pengaturan.`;
    else if (jumlah > 1) desk += ` Semua ${jumlah} sumber sudah dicoba.`;
    const tombol = [];
    const adaBerikut = !info.adaLagi && !!kanalBerikutnya();
    if (adaBerikut) tombol.push(["berikut", "Channel berikutnya", "tombol-utama", "skip_next"]);
    if (info.adaLagi && jumlah > 1) tombol.push(["lain", "Coba sumber lain", "tombol-utama", "arrow_forward"]);
    if (info.alasan !== "kosong") tombol.push(["ulang", "Coba lagi", adaBerikut || info.adaLagi ? "tombol-kedua" : "tombol-utama", "refresh"]);
    tombol.push(["pilih", "Pilih channel lain", "tombol-kedua", "view_list"]);
    st.innerHTML = kartuStatus({ ikonNama: t.ikon, warna: t.warna, judul: t.judul, desk, tombol });
    if (!info.adaLagi && kanal) catatGagal(kanal.id, true);
    perbaruiInfo();
    bangunkan();
  }
}

function labelKualitas() {
  const m = pemutar?.mode;
  const h = pemutar?.tinggiSekarang;
  if (typeof m === "number") return h ? `${h}p` : "Manual";
  const nama = m === "hemat" ? "Hemat" : m === "hd" ? "Full HD" : "Otomatis";
  return h ? `${nama} ${h}p` : nama;
}

function perbaruiInfo() {
  if (!kanal) return;
  const sama = pemutar?.channel === kanal;
  const h = sama ? pemutar.tinggiSekarang : 0;
  const jumlah = sama ? pemutar.sumber.length : jumlahSumber(kanal);
  const bagian = [namaNegara(kanal.negara, kanal.negaraNama), katUtama(kanal), h ? `${h}p` : teksKualitas(kanal),
    jumlah ? `sumber ${(sama ? pemutar.ke : 0) + 1}/${jumlah}` : "belum ada sumber"];
  $("#infoNama").textContent = kanal.nama;
  $("#infoKet").textContent = bagian.join(" · ");
  $("#labelKualitas").textContent = labelKualitas();
  $("#tKualitas").setAttribute("aria-label", `Kualitas gambar: ${labelKualitas()}`);
}

/* ======================= Memutar channel ======================= */

function tandaiBaris() {
  $$("#epg .epg-baris[data-id]").forEach((b) => {
    const ya = !!kanal && b.dataset.id === kanal.id;
    b.classList.toggle("diputar", ya);
    const ket = $(".ket-putar", b);
    if (ket) ket.hidden = !ya;
  });
}

function gambarKanal(ch) {
  $("#pemutar").style.setProperty("--hue", hue(ch.id));
  $("#latar").innerHTML = ch.logo ? logoHtml(ch, "") : "";
  $("#infoLogo").innerHTML = ch.logo
    ? `<img src="${esc(ch.logo)}" alt="" referrerpolicy="no-referrer" data-inisial="${esc(inisial(ch.nama))}">`
    : esc(inisial(ch.nama));
  $("#infoNama").textContent = ch.nama;
}

/** Channel setelah channel yang sedang dipilih di panduan (berputar ke awal). */
function kanalBerikutnya() {
  const daftar = (hasilPanduan.length ? hasilPanduan : semuaPanduan).filter((c) => c !== kanal && (c.sumber || []).length);
  if (!daftar.length) return null;
  const semua = hasilPanduan.length ? hasilPanduan : semuaPanduan;
  const i = semua.findIndex((c) => c.id === kanal?.id);
  for (let k = 1; k <= semua.length; k++) { const c = semua[(i + k) % semua.length]; if (c && c.id !== kanal?.id && (c.sumber || []).length && !pernahGagal(c.id)) return c; }
  return daftar[0];
}

async function putarKanal(ch, opsi = {}) {
  if (!ch) return;
  if (ch === kanal && pemutar.channel === ch && !video().paused && video().style.opacity === "1") {
    if (opsi.gulir) $("#pemutar").scrollIntoView({ behavior: "smooth", block: "start" });
    return; // sudah diputar
  }
  kanal = ch;
  gambarKanal(ch);
  tandaiBaris();
  if (opsi.gulir) $("#pemutar").scrollIntoView({ behavior: "smooth", block: "start" });

  if (!bolehTampil(ch)) {
    pemutar.hentikan(); tampilkanVideo(false);
    $("#infoKet").textContent = "Disembunyikan oleh kontrol orang tua";
    $("#statusPemutar").innerHTML = kartuStatus({ ikonNama: "shield", warna: "var(--live)", judul: "Channel ini tidak tersedia untuk profil ini",
      desk: "Kontrol orang tua menyembunyikan channel ini. Pilih channel lain dari panduan di bawah.",
      tombol: [["pilih", "Pilih channel lain", "tombol-utama", "view_list"]] });
    return;
  }
  if (terkunci(ch)) {
    pemutar.hentikan(); tampilkanVideo(false);
    $("#statusPemutar").innerHTML = pesanMemuat("Menunggu PIN orang tua…");
    const ok = await mintaPin(`Masukkan PIN untuk membuka ${ch.nama}`);
    if (kanal !== ch) return; // pengguna sudah memilih channel lain
    if (!ok) {
      $("#infoKet").textContent = "Dikunci orang tua";
      $("#statusPemutar").innerHTML = kartuStatus({ ikonNama: "lock", warna: "var(--warning)", judul: "Channel ini dikunci orang tua",
        desk: "Masukkan PIN orang tua untuk menonton channel ini.",
        tombol: [["pin", "Masukkan PIN", "tombol-utama", "lock"], ["pilih", "Pilih channel lain", "tombol-kedua", "view_list"]] });
      return;
    }
  }
  document.title = `${ch.nama} — TV Langsung — NUSA TV`;
  const u = new URL(location.href);
  u.searchParams.set("negara", ch.negara); u.searchParams.set("ch", ch.id);
  history.replaceState(null, "", u);
  pindahKarena = null;
  pemutar.putar(ch);
  perbaruiInfo();
}

/* ======================= Kendali pemutar ======================= */

function formatWaktu(det) {
  det = Math.max(0, Math.round(det));
  const j = Math.floor(det / 3600), m = Math.floor((det % 3600) / 60), d = det % 60;
  return j ? `${j}:${dua(m)}:${dua(d)}` : `${dua(m)}:${dua(d)}`;
}

function rentang() {
  const v = video();
  const s = v.seekable;
  const akhir = pemutar?.tepiLangsung || 0;
  if (s.length) return [s.start(0), Math.max(s.end(s.length - 1), akhir)];
  return [0, v.duration && isFinite(v.duration) ? v.duration : Math.max(v.currentTime, akhir)];
}

function geserKe(t) {
  const v = video();
  const [a, b] = rentang();
  if (!(b > a)) return;
  v.currentTime = Math.min(b, Math.max(a, t));
  perbaruiGaris();
}
const geser = (d) => geserKe(video().currentTime + d);

let tarikPersen = null; // posisi sementara saat penggeser ditarik
function perbaruiGaris() {
  const v = video();
  const [a, b] = rentang();
  const lebar = b - a;
  let posisi = lebar > 1 ? ((v.currentTime - a) / lebar) * 100 : 100;
  if (tarikPersen != null) posisi = tarikPersen;
  posisi = Math.min(100, Math.max(0, posisi));
  let simpanan = posisi;
  if (v.buffered.length && lebar > 1) simpanan = ((v.buffered.end(v.buffered.length - 1) - a) / lebar) * 100;
  $("#terisi").style.width = posisi + "%";
  $("#kenop").style.left = posisi + "%";
  $("#tersimpan").style.width = Math.min(100, Math.max(posisi, simpanan)) + "%";
  const tunda = tarikPersen != null ? (lebar * (100 - tarikPersen)) / 100 : (pemutar?.tepiLangsung || b) - v.currentTime;
  const tertunda = lebar > 1 && tunda > 8;
  const teks = tertunda ? `Tertunda ${formatWaktu(tunda)}` : "Siaran langsung";
  $("#teksTunda").textContent = teks;
  const p = $("#penggeser");
  p.setAttribute("aria-valuenow", String(Math.round(posisi)));
  p.setAttribute("aria-valuetext", teks);
  const lencana = $(".waktu-siaran .lencana");
  if (lencana) lencana.style.background = tertunda ? "var(--outline-kuat)" : "";
}

let diamTimer = 0;
let bangunDariDiam = false;
function bangunkan() {
  const pem = $("#pemutar");
  pem.classList.remove("diam");
  clearTimeout(diamTimer);
  diamTimer = setTimeout(() => {
    const v = video();
    if (!v.paused && v.style.opacity !== "0" && $("#popKualitas").hidden && !pem.querySelector(":focus-visible")) pem.classList.add("diam");
  }, DIAM_MS);
}

function alihPutar() {
  const v = video();
  if (v.paused) {
    v.play().then(() => { if ($("#statusPemutar .kartu-status [data-st=putar]")) $("#statusPemutar").innerHTML = ""; }).catch(() => {});
  } else v.pause();
}

function alihTeks() {
  const tTeks = $("#tTeks");
  const v = video();
  const hls = pemutar.hls;
  const trekHls = hls?.subtitleTracks || [];
  const trekVideo = [...v.textTracks].filter((t) => t.kind === "subtitles" || t.kind === "captions");
  if (!trekHls.length && !trekVideo.length) { toast("Channel ini tidak menyediakan teks terjemahan."); return; }
  const nyala = tTeks.getAttribute("aria-pressed") !== "true";
  if (trekHls.length) { hls.subtitleDisplay = nyala; hls.subtitleTrack = nyala ? 0 : -1; }
  if (!trekHls.length || !nyala) trekVideo.forEach((t, i) => { t.mode = nyala && i === 0 ? "showing" : "disabled"; });
  tTeks.setAttribute("aria-pressed", String(nyala));
  tTeks.classList.toggle("cc-aktif", nyala);
  toast(nyala ? "Teks terjemahan dinyalakan" : "Teks terjemahan dimatikan");
}

function namaJalur(t, i) {
  return t?.name || (t?.lang ? namaBahasa(t.lang) : `Jalur ${i + 1}`);
}
function alihAudio() {
  const hls = pemutar.hls;
  const trek = hls?.audioTracks || [];
  if (trek.length < 2) { toast("Channel ini hanya punya satu jalur suara."); return; }
  const baru = (Math.max(0, hls.audioTrack) + 1) % trek.length;
  hls.audioTrack = baru;
  const nama = namaJalur(trek[baru], baru);
  $("#tAudio").title = `Jalur suara: ${nama}`;
  toast(`Jalur suara: ${nama} (${baru + 1} dari ${trek.length})`);
}

const MODE_KUALITAS = [["auto", "Otomatis (hemat kuota)"], ["hemat", "Hemat data 480p"], ["hd", "Full HD 1080p"]];

function gambarMenuKualitas() {
  const pop = $("#popKualitas");
  const m = pemutar.mode;
  const h = pemutar.tinggiSekarang;
  const level = (pemutar.hls?.levels || []).map((l, i) => ({ i, h: l.height || 0, bit: l.bitrate || 0 }))
    .filter((l) => l.h).sort((a, b) => b.h - a.h || b.bit - a.bit);
  const item = (aktif, data, teks, ket = "") => `<button type="button" class="item ${aktif ? "aktif" : ""}" role="menuitemradio" aria-checked="${aktif}" ${data}>
      <span style="width:1.333rem;display:inline-flex">${aktif ? ikon("check") : ""}</span><span>${esc(teks)}</span>${ket ? `<span class="teks2 angka" style="margin-left:auto">${esc(ket)}</span>` : ""}</button>`;
  pop.innerHTML = `<p class="teks2" style="padding:8px 20px;font-size:.889rem">Kualitas gambar</p>`
    + MODE_KUALITAS.map(([k, t]) => item(m === k, `data-mode="${k}"`, t, m === k && h ? `${h}p` : "")).join("")
    + (level.length
      ? "<hr>" + level.map((l) => item(m === l.i, `data-level="${l.i}"`, `${l.h}p`, l.bit ? `${(l.bit / 1e6).toFixed(1).replace(".", ",")} Mbps` : "")).join("")
      : `<p class="teks2" style="padding:8px 20px;font-size:.889rem">${pemutar.hls ? "Pilihan resolusi muncul setelah siaran dimuat." : "Browser ini mengatur resolusi sendiri."}</p>`);
}

function tutupMenuKualitas() {
  $("#popKualitas").hidden = true;
  $("#tKualitas").setAttribute("aria-expanded", "false");
}

function pasangKendali() {
  const v = video();
  const pem = $("#pemutar");
  const tPutar = $("#tPutar");

  const gambarPutar = () => {
    tPutar.innerHTML = ikon(v.paused ? "play" : "pause");
    tPutar.setAttribute("aria-label", v.paused ? "Putar siaran" : "Jeda siaran");
    tPutar.title = v.paused ? "Putar (Spasi)" : "Jeda (Spasi)";
    if (v.paused) { pem.classList.remove("diam"); clearTimeout(diamTimer); } else bangunkan();
  };
  tPutar.addEventListener("click", alihPutar);
  v.addEventListener("click", () => { if (bangunDariDiam) { bangunDariDiam = false; return; } alihPutar(); });
  v.addEventListener("dblclick", () => $("#tPenuh").click());
  v.addEventListener("play", gambarPutar);
  v.addEventListener("pause", gambarPutar);
  v.addEventListener("timeupdate", perbaruiGaris);
  v.addEventListener("progress", perbaruiGaris);
  v.addEventListener("waiting", () => {
    if (v.style.opacity === "1" && !$("#statusPemutar").innerHTML.trim()) $("#statusPemutar").innerHTML = pesanMemuat("Menyangga siaran…");
  });
  v.addEventListener("playing", () => {
    if (!pindahKarena && $("#statusPemutar .pesan-memuat") && v.style.opacity === "1") $("#statusPemutar").innerHTML = "";
  });

  // maju / mundur / ke siaran langsung
  $("#tMundur").addEventListener("click", () => geser(-30));
  $("#tMaju").addEventListener("click", () => geser(30));
  $("#tLangsung").addEventListener("click", () => {
    geserKe(pemutar.tepiLangsung || rentang()[1]);
    v.play().catch(() => {});
  });

  // garis waktu: klik, tarik, papan ketik
  const p = $("#penggeser");
  const persenDari = (x) => { const r = p.getBoundingClientRect(); return Math.min(100, Math.max(0, ((x - r.left) / r.width) * 100)); };
  p.addEventListener("pointerdown", (e) => {
    p.setPointerCapture?.(e.pointerId);
    tarikPersen = persenDari(e.clientX);
    perbaruiGaris();
  });
  p.addEventListener("pointermove", (e) => { if (tarikPersen != null) { tarikPersen = persenDari(e.clientX); perbaruiGaris(); } });
  const lepas = () => {
    if (tarikPersen == null) return;
    const [a, b] = rentang();
    const t = a + ((b - a) * tarikPersen) / 100;
    tarikPersen = null;
    geserKe(t);
  };
  p.addEventListener("pointerup", lepas);
  p.addEventListener("pointercancel", () => { tarikPersen = null; perbaruiGaris(); });
  p.addEventListener("keydown", (e) => {
    const aksi = { ArrowLeft: () => geser(-10), ArrowRight: () => geser(10), PageDown: () => geser(-60), PageUp: () => geser(60),
      Home: () => geserKe(rentang()[0]), End: () => geserKe(pemutar.tepiLangsung || rentang()[1]) }[e.key];
    if (aksi) { e.preventDefault(); aksi(); }
  });

  // suara (disimpan di perangkat)
  const tSuara = $("#tSuara"), vol = $("#volume");
  const awal = simpan.ambil("volume", { nilai: 0.7, bisu: false });
  v.volume = Math.min(1, Math.max(0, Number(awal.nilai ?? 0.7)));
  v.muted = !!awal.bisu;
  const gambarSuara = () => {
    const bisu = v.muted || v.volume === 0;
    tSuara.innerHTML = ikon(bisu ? "volume_off" : "volume_up");
    tSuara.setAttribute("aria-label", bisu ? "Nyalakan suara" : "Matikan suara");
    tSuara.title = bisu ? "Nyalakan suara (M)" : "Matikan suara (M)";
    vol.value = bisu ? 0 : Math.round(v.volume * 100);
    vol.setAttribute("aria-valuetext", bisu ? "Suara mati" : `Volume ${vol.value} persen`);
  };
  const simpanSuara = () => simpan.taruh("volume", { nilai: v.volume, bisu: v.muted });
  tSuara.addEventListener("click", () => {
    v.muted = !v.muted;
    if (!v.muted && v.volume === 0) v.volume = 0.7;
    gambarSuara(); simpanSuara();
  });
  vol.addEventListener("input", () => {
    v.volume = vol.value / 100;
    v.muted = Number(vol.value) === 0;
    gambarSuara(); simpanSuara();
  });
  v.addEventListener("volumechange", gambarSuara);
  gambarSuara();

  $("#tTeks").addEventListener("click", alihTeks);
  $("#tAudio").addEventListener("click", alihAudio);

  // menu kualitas
  const pop = $("#popKualitas"), tK = $("#tKualitas");
  tK.addEventListener("click", (e) => {
    e.stopPropagation();
    const buka = pop.hidden;
    $$(".pop").forEach((x) => { x.hidden = true; });
    $$("[data-pop][aria-expanded='true']").forEach((b) => b.setAttribute("aria-expanded", "false"));
    if (buka) gambarMenuKualitas();
    pop.hidden = !buka;
    tK.setAttribute("aria-expanded", String(buka));
    if (buka) (pop.querySelector(".item.aktif") || pop.querySelector(".item"))?.focus();
  });
  pop.addEventListener("click", (e) => {
    const b = e.target.closest("button.item");
    if (!b) return;
    e.stopPropagation();
    const mode = b.dataset.level != null ? Number(b.dataset.level) : b.dataset.mode;
    pemutar.aturMode(mode);
    tutupMenuKualitas();
    tK.focus();
    const nama = typeof mode === "number" ? `${pemutar.hls?.levels?.[mode]?.height || ""}p (tetap)` : MODE_KUALITAS.find((x) => x[0] === mode)[1];
    toast(`Kualitas gambar: ${nama}`);
    perbaruiInfo();
  });
  pop.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const item = $$("button.item", pop);
    const i = item.indexOf(document.activeElement);
    item[(i + (e.key === "ArrowDown" ? 1 : -1) + item.length) % item.length]?.focus();
  });

  // sumber berikutnya
  $("#tSumber").addEventListener("click", () => {
    if (!kanal || pemutar.channel !== kanal) return;
    const n = pemutar.sumber.length;
    if (!n) { toast("Channel ini belum punya sumber siaran."); return; }
    if (n < 2) { toast("Channel ini hanya punya satu sumber. Memuat ulang…"); pemutar.putar(kanal); return; }
    pemutar.sumberBerikutnya();
    toast(`Pindah ke sumber ${pemutar.ke + 1} dari ${n}`);
  });

  // gambar dalam gambar
  const tPip = $("#tPip");
  if (!document.pictureInPictureEnabled && !v.webkitSupportsPresentationMode) tPip.hidden = true;
  tPip.addEventListener("click", async () => {
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else if (v.requestPictureInPicture) await v.requestPictureInPicture();
      else v.webkitSetPresentationMode?.(v.webkitPresentationMode === "picture-in-picture" ? "inline" : "picture-in-picture");
    } catch { toast("Gambar dalam gambar baru bisa dipakai setelah siaran berjalan."); }
  });
  v.addEventListener("enterpictureinpicture", () => tPip.setAttribute("aria-label", "Keluar dari gambar dalam gambar"));
  v.addEventListener("leavepictureinpicture", () => tPip.setAttribute("aria-label", "Gambar dalam gambar"));

  // mode bioskop (diingat)
  const tTeater = $("#tTeater");
  const aturTeater = (on) => {
    pem.classList.toggle("teater", on);
    tTeater.setAttribute("aria-pressed", String(on));
    tTeater.setAttribute("aria-label", on ? "Keluar dari mode bioskop" : "Mode bioskop");
    tTeater.title = on ? "Keluar dari mode bioskop" : "Mode bioskop";
  };
  aturTeater(!!simpan.ambil("teater", false));
  tTeater.addEventListener("click", () => {
    const on = !pem.classList.contains("teater");
    aturTeater(on);
    simpan.taruh("teater", on);
    if (on) pem.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  // layar penuh
  const tPenuh = $("#tPenuh");
  tPenuh.addEventListener("click", () => {
    if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else if (pem.requestFullscreen) pem.requestFullscreen().catch(() => toast("Layar penuh tidak bisa dibuka di sini."));
    else if (pem.webkitRequestFullscreen) pem.webkitRequestFullscreen();
    else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
    else toast("Browser ini tidak mendukung layar penuh.");
  });
  const saatPenuh = () => {
    const penuh = !!(document.fullscreenElement || document.webkitFullscreenElement);
    tPenuh.innerHTML = ikon(penuh ? "fullscreen_exit" : "fullscreen");
    tPenuh.setAttribute("aria-label", penuh ? "Keluar dari layar penuh" : "Layar penuh");
    tPenuh.title = penuh ? "Keluar dari layar penuh (F)" : "Layar penuh (F)";
  };
  document.addEventListener("fullscreenchange", saatPenuh);
  document.addEventListener("webkitfullscreenchange", saatPenuh);

  // tombol pada kartu status
  $("#statusPemutar").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-st]");
    if (!b) return;
    const aksi = b.dataset.st;
    if (aksi === "lain") pemutar.sumberBerikutnya();
    else if (aksi === "ulang") { if (kanal) putarKanal(kanal); else muatAwal(); }
    else if (aksi === "putar") { $("#statusPemutar").innerHTML = ""; v.play().catch(() => toast("Siaran belum bisa diputar. Coba lagi.", "galat")); }
    else if (aksi === "bisu") { v.muted = true; $("#statusPemutar").innerHTML = ""; v.play().catch(() => {}); }
    else if (aksi === "pin") putarKanal(kanal);
    else if (aksi === "pilih") keDaftarChannel();
    else if (aksi === "berikut") { const n = kanalBerikutnya(); if (n) putarKanal(n); else keDaftarChannel(); }
    else if (aksi === "negara") { $("#panduan").scrollIntoView({ behavior: "smooth" }); $("#pilihNegara").focus({ preventScroll: true }); }
    else if (aksi === "muatUlang") muatAwal();
  });

  // pintasan papan ketik
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t.closest?.("input,select,textarea,dialog,[contenteditable],[role=slider],[role=tablist],.pop")) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === " " || k === "k") {
      if (k === " " && t.closest?.("button,a,[role=button]")) return; // spasi menekan tombol yang sedang fokus
      e.preventDefault(); alihPutar();
    } else if (k === "m") $("#tSuara").click();
    else if (k === "f") $("#tPenuh").click();
    else if (k === "c") alihTeks();
    else if (k === "ArrowLeft") { e.preventDefault(); geser(-10); }
    else if (k === "ArrowRight") { e.preventDefault(); geser(10); }
    else return;
    bangunkan();
  });

  // sembunyikan kendali setelah 3 detik diam
  pem.addEventListener("mousemove", bangunkan, { passive: true });
  pem.addEventListener("focusin", bangunkan);
  pem.addEventListener("keydown", bangunkan);
  pem.addEventListener("touchstart", () => { bangunDariDiam = pem.classList.contains("diam"); bangunkan(); }, { passive: true });
  pem.addEventListener("mouseleave", () => {
    if (!v.paused && v.style.opacity !== "0" && $("#popKualitas").hidden) { clearTimeout(diamTimer); pem.classList.add("diam"); }
  });

  // koneksi kembali setelah offline
  window.addEventListener("online", () => {
    if (gagalTerakhir === "offline" && kanal) { toast("Koneksi kembali. Memuat ulang siaran…"); putarKanal(kanal); }
  });
}

function keDaftarChannel() {
  $("#panduan").scrollIntoView({ behavior: "smooth", block: "start" });
  setTimeout(() => $("#cariPanduan").focus({ preventScroll: true }), 400);
}

/* ======================= Panduan (EPG) ======================= */

function labelHari(i) {
  if (i === 0) return "Hari ini";
  if (i === 1) return "Besok";
  const d = new Date(); d.setDate(d.getDate() + i);
  const hari = d.toLocaleDateString("id-ID", { weekday: "long" });
  return `${hari.charAt(0).toUpperCase() + hari.slice(1)} ${d.getDate()}`;
}

function gambarHari() {
  const tab = $("#tabHari");
  tab.innerHTML = [0, 1, 2, 3].map((i) =>
    `<button type="button" role="tab" id="hari${i}" aria-selected="${i === hariKe}" tabindex="${i === hariKe ? 0 : -1}" aria-controls="epg" data-hari="${i}">${esc(labelHari(i))}</button>`).join("");
}

function pilihHari(i, fokus = false) {
  hariKe = i;
  gambarHari();
  if (fokus) $(`#hari${i}`)?.focus();
  gambarPanduan();
}

function saringPanduan() {
  const q = $("#cariPanduan").value.trim().toLowerCase();
  const g = $("#pilihGenre").value;
  hasilPanduan = semuaPanduan.filter((c) => (!g || (c.kategori || []).includes(g))
    && (!q || c.nama.toLowerCase().includes(q)
      || (c.kategori || []).some((k) => namaKategori(k).toLowerCase().includes(q) || k.includes(q))
      || (c.bahasa || []).some((b) => namaBahasa(b).toLowerCase().includes(q))));
}

function waktuJendela() {
  const { mulai, persen } = jendelaWaktu();
  const awal = new Date(mulai);
  awal.setDate(awal.getDate() + hariKe);
  const akhir = new Date(awal.getTime() + 180 * 60000);
  return { awal, akhir, persen: hariKe === 0 ? persen : null };
}

function htmlBaris(c, w) {
  const diputar = !!kanal && c.id === kanal.id;
  const bhs = (c.bahasa || [])[0];
  const kodeBahasa = bhs ? String(bhs).slice(0, 3).toUpperCase() : String(c.negara || "").toUpperCase();
  const judulBahasa = bhs ? namaBahasa(bhs) : namaNegara(c.negara, c.negaraNama);
  const rentangJam = `${jam(w.awal)} - ${jam(w.akhir)}`;
  const judul = `Siaran langsung ${katUtama(c)}`;
  return `
    <div class="epg-baris ${diputar ? "diputar" : ""}" data-id="${esc(c.id)}">
      <div class="kolom-kanal" tabindex="0" role="button" data-putar aria-label="Putar ${esc(c.nama)}">
        <span class="nomor angka">${c._no || ""}</span>
        <span class="ubin-logo">${c.logo ? `<img src="${esc(c.logo)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-inisial="${esc(inisial(c.nama))}">` : esc(inisial(c.nama))}</span>
        <div class="nama-kanal">
          <span class="potong">${esc(c.nama)}</span>
          <div class="bahasa-kanal">${bendera(c.negara)}<span title="${esc(judulBahasa)}">${esc(kodeBahasa)}</span><span class="ket-putar" ${diputar ? "" : "hidden"}>· Diputar</span>${pernahGagal(c.id) ? `<span title="Baru-baru ini gagal diputar" style="color:var(--warning)">· sempat gagal</span>` : ""}</div>
        </div>
      </div>
      <div class="epg-acara">
        <div class="blok" tabindex="0" role="button" data-putar aria-label="Tonton ${esc(c.nama)}: ${esc(judul)}, ${rentangJam}. Jadwal acara rinci belum tersedia.">
          <span class="judul potong">${esc(judul)}</span>
          <span class="jam angka potong">${rentangJam}${w.persen == null ? " · jadwal acara belum tersedia" : ` · ${esc(katSemua(c))}`}</span>
          ${w.persen != null ? `<div class="bilah-blok" aria-hidden="true"><div style="width:${w.persen.toFixed(1)}%"></div></div>` : ""}
        </div>
      </div>
    </div>`;
}

function htmlLebih() {
  const sisa = hasilPanduan.length - tampil;
  return sisa > 0
    ? `<div class="lebih-banyak"><button type="button" class="tombol tombol-kedua" id="tLebih">${ikon("expand_more")}<span>Tampilkan lebih banyak channel</span><span class="teks2 angka">(${angka(sisa)} lagi)</span></button></div>`
    : "";
}

function gambarPanduan() {
  sembunyikanPratinjau();
  saringPanduan();
  const epg = $("#epg");
  const w = waktuJendela();
  mulaiJendela = jendelaWaktu().mulai.getTime();
  const slot = Array.from({ length: 6 }, (_, i) => jam(new Date(w.awal.getTime() + i * 30 * 60000)));
  const sekarang = new Date();
  const kosong = !hasilPanduan.length;
  const adaSaring = $("#cariPanduan").value.trim() || $("#pilihGenre").value;
  epg.innerHTML = `
    <div class="epg-kepala">
      <div class="kolom-kanal"><span>Channel</span><span class="angka">${angka(hasilPanduan.length)} langsung</span></div>
      <div class="penggaris">
        ${slot.map((s) => `<div class="angka">${s}</div>`).join("")}
        ${w.persen != null ? `<span class="lencana-sekarang angka" id="lencanaSekarang" style="left:${w.persen.toFixed(2)}%"><span class="titik" aria-hidden="true"></span><span>${jam(sekarang)}</span></span>` : ""}
      </div>
    </div>
    <div class="epg-badan">
      ${hariKe !== 0 ? `<p class="ringkas" style="padding:16px 20px;border-bottom:1px solid var(--outline);background:var(--surface)">Penyiar belum mengirim jadwal acara untuk ${esc(labelHari(hariKe).toLowerCase())}. Semua channel di bawah siaran langsung 24 jam — pilih satu untuk menonton sekarang.</p>` : ""}
      ${w.persen != null && !kosong ? `<div class="garis-sekarang" aria-hidden="true"><div id="garisSekarang" style="left:${w.persen.toFixed(2)}%"></div></div>` : ""}
      ${kosong ? `<div style="padding:32px 20px;display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center">
          <h2 class="judul-sub">${adaSaring ? "Tidak ada channel yang cocok" : `Belum ada channel di ${esc(namaNegara(kodePanduan))}`}</h2>
          <p class="ringkas">${adaSaring ? "Coba kata lain, atau pilih Semua genre." : "Pilih negara lain, atau periksa pengaturan kontrol orang tua."}</p>
          ${adaSaring ? `<button type="button" class="tombol tombol-kedua" id="hapusSaring">${ikon("close")}<span>Hapus saringan</span></button>` : ""}
        </div>` : hasilPanduan.slice(0, tampil).map((c) => htmlBaris(c, w)).join("")}
    </div>
    ${htmlLebih()}`;
}

function tambahBaris() {
  const dari = tampil;
  tampil += PER_HALAMAN;
  const w = waktuJendela();
  const badan = $("#epg .epg-badan");
  badan.insertAdjacentHTML("beforeend", hasilPanduan.slice(dari, tampil).map((c) => htmlBaris(c, w)).join(""));
  $("#epg .lebih-banyak")?.remove();
  $("#epg").insertAdjacentHTML("beforeend", htmlLebih());
  $(`#epg .epg-baris[data-id="${CSS.escape(hasilPanduan[dari]?.id || "")}"] .kolom-kanal`)?.focus({ preventScroll: true });
}

/** Tiap 30 detik: geser garis "sekarang" tanpa menggambar ulang (kecuali jendela 3 jam berganti). */
function perbaruiWaktu() {
  if (hariKe !== 0) return;
  if (jendelaWaktu().mulai.getTime() !== mulaiJendela) { if (!$(".pratinjau.tampil")) gambarPanduan(); return; }
  const { persen } = jendelaWaktu();
  const l = $("#lencanaSekarang");
  if (l) { l.style.left = persen.toFixed(2) + "%"; l.lastElementChild.textContent = jam(new Date()); }
  const g = $("#garisSekarang");
  if (g) g.style.left = persen.toFixed(2) + "%";
  $$("#epg .bilah-blok > div").forEach((d) => { d.style.width = persen.toFixed(1) + "%"; });
}

/* ---------- pratinjau saat kursor di atas blok ---------- */
let pratinjau = null;
let pratinjauTimer = 0;
function sembunyikanPratinjau() {
  clearTimeout(pratinjauTimer);
  pratinjau?.classList.remove("tampil");
}
function tampilkanPratinjau(c, blok, x) {
  if (!pratinjau) {
    pratinjau = el('<aside class="pratinjau" aria-label="Pratinjau channel"></aside>');
    pratinjau.addEventListener("click", (e) => {
      e.stopPropagation();
      const b = e.target.closest("[data-p]");
      const ch = semuaPanduan.find((k) => k.id === pratinjau.dataset.id);
      if (!b || !ch) return;
      if (b.dataset.p === "putar") { sembunyikanPratinjau(); putarKanal(ch, { gulir: true }); }
      else {
        const masuk = alihDaftar(ch);
        b.innerHTML = `${ikon(masuk ? "check" : "add")}<span>${masuk ? "Di Daftar Saya" : "Daftar Saya"}</span>`;
      }
    });
  }
  const w = waktuJendela();
  const ada = diDaftar(c.id);
  pratinjau.dataset.id = c.id;
  pratinjau.innerHTML = `
    <div class="gambar kartu-gambar" style="--hue:${hue(c.id)}">${logoHtml(c)}
      <span class="pil-langsung kecil" style="position:absolute;top:12px;left:12px"><span class="titik" aria-hidden="true"></span>LANGSUNG</span></div>
    <h3>${esc(c.nama)}</h3>
    <p class="angka">${jam(w.awal)} - ${jam(w.akhir)} · Siaran langsung ${esc(katUtama(c))}</p>
    <p>${esc(namaNegara(c.negara, c.negaraNama))} · ${esc(katSemua(c))} · ${jumlahSumber(c)} sumber siaran, hingga ${esc(teksKualitas(c))}. Jadwal acara rinci belum tersedia dari penyiar.</p>
    <div class="baris-aksi" style="padding-top:8px;gap:12px">
      <button type="button" class="tombol tombol-utama" data-p="putar" style="padding:0 20px">${ikon("play")}<span>Tonton</span></button>
      <button type="button" class="tombol tombol-sunyi" data-p="daftar" style="padding:0 20px">${ikon(ada ? "check" : "add")}<span>${ada ? "Di Daftar Saya" : "Daftar Saya"}</span></button>
    </div>`;
  const acara = blok.parentElement;
  const lebar = acara.clientWidth;
  const r = acara.getBoundingClientRect();
  const s = (window.NUSATV_SKALA && window.NUSATV_SKALA()) || 1; // clientX & rect ikut zoom, lebar tidak
  const kiri = Math.max(12, Math.min(x != null ? (x - r.left) / s + 24 : lebar * 0.35 + 24, lebar - 354));
  pratinjau.style.left = kiri + "px";
  // baris dekat bawah: buka ke atas supaya tidak menutupi tombol "lebih banyak"
  const baris = blok.closest(".epg-baris");
  const semua = $$("#epg .epg-baris[data-id]");
  const keBawah = semua.indexOf(baris) < semua.length - 2 || semua.length < 3;
  pratinjau.style.top = keBawah ? "12px" : "auto";
  pratinjau.style.bottom = keBawah ? "auto" : "12px";
  acara.append(pratinjau);
  pratinjau.classList.add("tampil");
}

function pasangPanduan() {
  const epg = $("#epg");
  const cari = (t) => semuaPanduan.find((c) => c.id === t.closest(".epg-baris")?.dataset.id);
  epg.addEventListener("click", (e) => {
    if (e.target.closest("#tLebih")) { tambahBaris(); return; }
    if (e.target.closest("#hapusSaring")) { $("#cariPanduan").value = ""; $("#pilihGenre").value = ""; tampil = PER_HALAMAN; gambarPanduan(); return; }
    if (e.target.closest("#ulangPanduan")) { muatPanduan(kodePanduan); return; }
    if (e.target.closest(".pratinjau")) return;
    const t = e.target.closest("[data-putar]");
    if (!t) return;
    const ch = cari(t);
    if (ch) { sembunyikanPratinjau(); putarKanal(ch, { gulir: true }); }
  });
  epg.addEventListener("keydown", (e) => {
    const t = e.target.closest?.("[data-putar]");
    if (!t || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    const ch = cari(t);
    if (ch) putarKanal(ch, { gulir: true });
  });
  const bisaHover = window.matchMedia("(hover: hover) and (pointer: fine)");
  epg.addEventListener("mouseover", (e) => {
    if (!bisaHover.matches) return;
    const blok = e.target.closest(".blok");
    if (!blok || blok.contains(e.relatedTarget)) return;
    const ch = cari(blok);
    if (!ch) return;
    clearTimeout(pratinjauTimer);
    const x = e.clientX;
    pratinjauTimer = setTimeout(() => tampilkanPratinjau(ch, blok, x), 350);
  });
  epg.addEventListener("mouseout", (e) => {
    const baris = e.target.closest(".epg-baris");
    if (baris && !baris.contains(e.relatedTarget)) sembunyikanPratinjau();
  });
  epg.addEventListener("mouseleave", sembunyikanPratinjau);
  window.addEventListener("scroll", () => { if (pratinjau?.classList.contains("tampil")) sembunyikanPratinjau(); }, { passive: true });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") sembunyikanPratinjau(); });

  // tab hari (panah kiri/kanan berpindah tab)
  const tab = $("#tabHari");
  tab.addEventListener("click", (e) => { const b = e.target.closest("[data-hari]"); if (b) pilihHari(Number(b.dataset.hari)); });
  tab.addEventListener("keydown", (e) => {
    const arah = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (arah) { e.preventDefault(); pilihHari((hariKe + arah + 4) % 4, true); }
    else if (e.key === "Home") { e.preventDefault(); pilihHari(0, true); }
    else if (e.key === "End") { e.preventDefault(); pilihHari(3, true); }
  });

  $("#pilihNegara").addEventListener("change", (e) => muatPanduan(e.target.value));
  $("#pilihGenre").addEventListener("change", () => { tampil = PER_HALAMAN; gambarPanduan(); });
  let tunda = 0;
  $("#cariPanduan").addEventListener("input", () => { clearTimeout(tunda); tunda = setTimeout(() => { tampil = PER_HALAMAN; gambarPanduan(); }, 150); });
  $("#cariPanduan").addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); $("#epg .epg-baris[data-id] .kolom-kanal")?.focus(); }
  });
  $("#tSekarang").addEventListener("click", keSekarang);
}

async function keSekarang() {
  if (hariKe !== 0) { hariKe = 0; gambarHari(); }
  if (kanal && kanal.negara !== kodePanduan && semuaPanduan.every((c) => c.id !== kanal.id)) {
    await muatPanduan(kanal.negara);
  } else gambarPanduan();
  let baris = kanal && $(`#epg .epg-baris[data-id="${CSS.escape(kanal.id)}"]`);
  if (!baris && kanal) {
    const i = hasilPanduan.findIndex((c) => c.id === kanal.id);
    if (i < 0 && ($("#cariPanduan").value || $("#pilihGenre").value)) {
      $("#cariPanduan").value = ""; $("#pilihGenre").value = "";
      saringPanduan();
    }
    const j = hasilPanduan.findIndex((c) => c.id === kanal.id);
    if (j >= 0) { tampil = Math.max(tampil, Math.ceil((j + 1) / PER_HALAMAN) * PER_HALAMAN); gambarPanduan(); }
    baris = $(`#epg .epg-baris[data-id="${CSS.escape(kanal.id)}"]`);
  }
  if (baris) {
    baris.scrollIntoView({ behavior: "smooth", block: "center" });
    $(".kolom-kanal", baris)?.focus({ preventScroll: true });
  } else {
    $("#epg").scrollIntoView({ behavior: "smooth", block: "start" });
    if (kanal) toast(`${kanal.nama} tidak ada di daftar panduan ini.`);
  }
}

function isiGenre() {
  const pilih = $("#pilihGenre");
  const lama = pilih.value;
  const hitung = {};
  for (const c of semuaPanduan) for (const k of c.kategori || []) hitung[k] = (hitung[k] || 0) + 1;
  const daftar = Object.entries(hitung).sort((a, b) => b[1] - a[1]);
  pilih.innerHTML = `<option value="">Semua genre</option>`
    + daftar.map(([k, n]) => `<option value="${esc(k)}">${esc(namaKategori(k))} (${angka(n)})</option>`).join("");
  pilih.value = hitung[lama] ? lama : "";
}

async function isiPilihNegara(kode) {
  const pilih = $("#pilihNegara");
  try {
    const indeks = await ambilIndeks();
    const daftar = [
      ...(playlistSaya().length ? [{ negara: KODE_PLAYLIST, nama: "Playlist saya", jumlah: playlistSaya().reduce((a, p) => a + (p.jumlah || 0), 0) }] : []),
      ...(indeks.negara || []),
    ].map((n) => ({ ...n, label: namaNegara(n.negara, n.nama) }));
    const [atas, sisa] = [daftar.filter((n) => n.negara === KODE_PLAYLIST || n.negara === "ID"), daftar.filter((n) => n.negara !== KODE_PLAYLIST && n.negara !== "ID")];
    sisa.sort((a, b) => a.label.localeCompare(b.label, "id"));
    const semua = [...atas, ...sisa];
    if (!semua.some((n) => n.negara === kode)) semua.unshift({ negara: kode, label: namaNegara(kode), jumlah: 0 });
    pilih.innerHTML = semua.map((n) => `<option value="${esc(n.negara)}">${esc(n.label)}${n.jumlah ? ` (${angka(n.jumlah)})` : ""}</option>`).join("");
  } catch {
    pilih.innerHTML = `<option value="${esc(kode)}">${esc(namaNegara(kode))}</option>`;
  }
  pilih.value = kodePanduan || kode;
}

function kerangkaPanduan() {
  $("#epg").innerHTML = `
    <div class="epg-kepala"><div class="kolom-kanal"><span>Channel</span><span>memuat…</span></div><div class="penggaris"></div></div>
    <div class="epg-badan kerangka" aria-label="Memuat panduan">${'<div class="epg-baris"><div class="kolom-kanal"></div><div class="epg-acara"></div></div>'.repeat(4)}</div>`;
}

function galatPanduan(pesan) {
  const offline = !navigator.onLine;
  $("#epg").innerHTML = `
    <div style="padding:32px 20px;display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center" role="alert">
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="8" y="12" width="32" height="22" rx="3" stroke="#A1A1AA" stroke-width="2"/><path d="M18 40H30M24 34V40" stroke="#A1A1AA" stroke-width="2" stroke-linecap="round"/><path d="M16 20L32 28M32 20L16 28" stroke="#E50914" stroke-width="2" stroke-linecap="round"/></svg>
      <h2 class="judul-sub">${offline ? "Anda sedang offline" : "Daftar channel gagal dimuat"}</h2>
      <p class="ringkas">${offline ? "Periksa koneksi internet, lalu coba lagi." : `Panduan untuk ${esc(namaNegara(kodePanduan))} belum bisa dibuka. ${esc(pesan || "")}`}</p>
      <button type="button" class="tombol tombol-kedua" id="ulangPanduan">${ikon("refresh")}<span>Coba lagi</span></button>
    </div>`;
}

/** Muat channel satu negara untuk panduan. Selesai dengan daftar channel atau null kalau gagal. */
async function muatPanduan(kode) {
  kodePanduan = kode;
  const pilih = $("#pilihNegara");
  if ([...pilih.options].some((o) => o.value === kode)) pilih.value = kode;
  kerangkaPanduan();
  try {
    const data = await ambilNegara(kode);
    if (kodePanduan !== kode) return null; // sudah berganti negara
    semuaPanduan = (data.channel || []).filter(bolehTampil);
    tampil = PER_HALAMAN;
    isiGenre();
    gambarPanduan();
    return data.channel || [];
  } catch (e) {
    if (kodePanduan === kode) { semuaPanduan = []; galatPanduan(e.message); }
    return null;
  }
}

/** Nilai channel unggulan: kualitas tinggi, banyak sumber, punya logo, dan tidak baru gagal. */
function skor(c) {
  return kualitasMaks(c) / 100 + jumlahSumber(c) * 2 + (c.logo ? 3 : 0) - (pernahGagal(c.id) ? 50 : 0) - (jumlahSumber(c) ? 0 : 100);
}

async function muatAwal() {
  const q = urlAwal;
  const kode = String(q.get("negara") || negaraAktif() || "ID").toUpperCase();
  const idDiminta = q.get("ch");
  $("#statusPemutar").innerHTML = pesanMemuat("Memuat daftar channel…");
  isiPilihNegara(kode);
  const semua = await muatPanduan(kode);
  if (!semua) {
    const offline = !navigator.onLine;
    $("#infoNama").textContent = offline ? "Anda sedang offline" : "Daftar channel gagal dimuat";
    $("#infoKet").textContent = "Belum ada siaran";
    $("#statusPemutar").innerHTML = kartuStatus({ ikonNama: offline ? "globe" : "warning", warna: "var(--warning)",
      judul: offline ? "Anda sedang offline" : "Daftar channel gagal dimuat",
      desk: offline ? "Periksa Wi-Fi atau data seluler, lalu coba lagi." : "Database channel belum bisa dibuka. Periksa koneksi Anda lalu coba lagi.",
      tombol: [["muatUlang", "Coba lagi", "tombol-utama", "refresh"]] });
    return;
  }
  let ch = idDiminta ? semua.find((c) => c.id === idDiminta) : null;
  if (idDiminta && !ch) toast("Channel yang diminta tidak ditemukan. Memutar channel pilihan.");
  if (!ch) {
    const boleh = semua.filter(bolehTampil);
    ch = [...boleh].sort((a, b) => skor(b) - skor(a))[0];
  }
  if (!ch) {
    $("#infoNama").textContent = `Belum ada channel di ${namaNegara(kode)}`;
    $("#infoKet").textContent = "Pilih negara lain dari panduan";
    $("#statusPemutar").innerHTML = kartuStatus({ ikonNama: "tv", judul: `Belum ada channel untuk ditampilkan di ${namaNegara(kode)}`,
      desk: "Pilih negara lain dari panduan di bawah, atau ubah pengaturan kontrol orang tua.",
      tombol: [["negara", "Pilih negara lain", "tombol-utama", "globe"]] });
    return;
  }
  // pastikan baris channel yang diputar sudah tergambar
  const i = hasilPanduan.findIndex((c) => c.id === ch.id);
  if (i >= tampil) { tampil = Math.ceil((i + 1) / PER_HALAMAN) * PER_HALAMAN; gambarPanduan(); }
  await putarKanal(ch);
}

export async function mulai() {
  urlAwal = new URLSearchParams(location.search);
  pemutar = new Pemutar(video(), { status: aturStatus, level: perbaruiInfo });
  pasangKendali();
  gambarHari();
  pasangPanduan();

  document.addEventListener("nusatv:negara", (e) => muatPanduan(e.detail));
  document.addEventListener("nusatv:saring", () => {
    if (!kodePanduan) return;
    ambilNegara(kodePanduan).then((d) => { semuaPanduan = (d.channel || []).filter(bolehTampil); isiGenre(); gambarPanduan(); }).catch(() => {});
    if (kanal && (!bolehTampil(kanal) || terkunci(kanal))) putarKanal(kanal);
  });
  document.addEventListener("nusatv:ukuran", () => sembunyikanPratinjau());
  setInterval(perbaruiWaktu, 30000);

  await muatAwal();
}
