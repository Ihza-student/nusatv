// Olahraga: semua channel olahraga dari konfigurasi DopamineTV (data-olahraga.js, dibuat tools/fetch-channels.mjs).
// Baris: beIN Sports, SPOTV, Sepak bola, MotoGP & balap, Bulu tangkis, Indonesia, lainnya.

import { $, $$, el, esc, ikon, angka, ambilOlahraga, ambilNegara, bolehTampil, kartuChannel, namaNegara, teksKualitas, jumlahSumber, kualitasMaks } from "./inti.js";

import { bukaYoutube } from "./youtube.js";

export const opsiKepala = {};

// Kanal YouTube RESMI (dicek 21-12-2026). SPOTV & beIN Sports 1/2 berbayar: siaran pertandingannya tidak
// boleh diputar gratis, tapi kanal resminya memberi siaran langsung sesekali dan highlight pertandingan.
const YT_RESMI = {
  spotv: [
    { nama: "SPOTV ASIA — video terbaru", id: "UCPI1ABrq09gmRG9QKgB5pIw", mode: "video" },
    { nama: "SPOTV ASIA — live", id: "UCPI1ABrq09gmRG9QKgB5pIw", mode: "live" },
    { nama: "SPOTV — video terbaru", id: "UCnXNukjRxXGD8aeZGRV-lYg", mode: "video" },
    { nama: "SPOTV — live", id: "UCnXNukjRxXGD8aeZGRV-lYg", mode: "live" },
  ],
  bein: [
    { nama: "beIN SPORTS Asia — video terbaru", id: "UCYtNSrfGdXooZYu_hkq18_w", mode: "video" },
    { nama: "beIN SPORTS Asia — live", id: "UCYtNSrfGdXooZYu_hkq18_w", mode: "live" },
  ],
};

function kartuYoutube(kelompok) {
  const daftar = YT_RESMI[kelompok];
  return el(`
    <div class="kisi empat yt-resmi">
      ${daftar.map((k, i) => `
        <button type="button" class="kartu kartu-yt" data-yt="${esc(kelompok)}" data-i="${i}" aria-label="Putar ${esc(k.nama)} di dalam aplikasi">
          <span class="kartu-gambar yt-gambar"><span class="yt-ikon" aria-hidden="true">${ikon("play")}</span>
            <span class="lencana-pojok pil-langsung kecil">${k.mode === "live" ? "LIVE" : "VIDEO"}</span></span>
          <span class="kartu-isi"><h3>${esc(k.nama)}</h3><span class="meta">Kanal YouTube resmi · diputar di sini</span></span>
        </button>`).join("")}
    </div>`);
}

const SEMUA = "semua";
const KOSONG = {
  spotv: "SPOTV adalah channel berbayar, jadi siaran langsungnya tidak tersedia gratis di sini. Di atas ada kanal YouTube resmi SPOTV (cuplikan dan siaran tertentu). Untuk MotoGP penuh: tonton di Trans7 (baris MotoGP di atas) atau berlangganan SPOTV lewat Vidio di menu Aplikasi.",
  bein: "beIN Sports 1, 2, dan seterusnya adalah channel berbayar. Siaran gratisnya tidak ada yang lolos uji di perangkat ini. Tonton secara resmi lewat Vidio di menu Aplikasi.",
  bulutangkis: "Belum ada channel khusus bulu tangkis di daftar DopamineTV. Pertandingan bulu tangkis biasanya tayang di channel olahraga umum di bawah.",
};
const PER_BARIS = 16;
let data = null;
let pilih = SEMUA;
let kataCari = "";

const skor = (c) => kualitasMaks(c) / 100 + jumlahSumber(c) * 2 + (c.logo ? 3 : 0) + (c.negara === "ID" ? 20 : 0);

function cocok(c) {
  if (!bolehTampil(c)) return false;
  if (!kataCari) return true;
  const t = `${c.nama} ${namaNegara(c.negara, c.negaraNama)}`.toLowerCase();
  return kataCari.split(/\s+/).every((k) => t.includes(k));
}

function baris(k, isi, penuh) {
  const s = el(`
    <section class="baris" aria-labelledby="or-${esc(k.id)}">
      <div class="baris-kepala">
        <h2 id="or-${esc(k.id)}">${esc(k.nama)} <span class="teks2 angka" style="font-weight:500;font-size:.944rem">${angka(isi.length)} channel${YT_RESMI[k.id] && !kataCari ? ` · ${angka(YT_RESMI[k.id].length)} YouTube resmi` : ""}</span></h2>
        ${!penuh && isi.length > PER_BARIS ? `<button type="button" class="lihat-semua" data-k="${esc(k.id)}"><span>Lihat semua</span>${ikon("chevron_right")}</button>` : ""}
      </div>
    </section>`);
  if (k.id === "motogp" && !kataCari && tvGratis.length) {
    s.append(el(`<p class="ringkas">MotoGP di Indonesia biasanya tayang gratis di Trans7 saat balapan berlangsung (tergantung hak siar musim ini). Pilih di bawah:</p>`));
    const kisiGratis = el(`<div class="kisi empat"></div>`);
    for (const c of tvGratis) kisiGratis.append(kartuChannel(c, { bar: "merah", meta: `TV gratis Indonesia · ${teksKualitas(c)}` }));
    s.append(kisiGratis);
  }
  if (k.id === "bein" && isi.length && !kataCari) s.append(el(`<p class="ringkas">Yang tampil hanya siaran beIN yang gratis dan lolos uji. beIN Sports 1, 2, dst. berbayar: tonton resmi lewat Vidio di menu Aplikasi.</p>`));
  if (YT_RESMI[k.id] && !kataCari) s.append(kartuYoutube(k.id));
  if (!isi.length) {
    s.append(el(`<p class="kosong-baris">${esc(kataCari ? `Tidak ada channel ${k.nama} yang cocok dengan pencarian.` : KOSONG[k.id] || "Belum ada channel di sini.")}</p>`));
    return s;
  }
  const kisi = el(`<div class="kisi empat"></div>`);
  for (const c of (penuh ? isi : isi.slice(0, PER_BARIS))) {
    kisi.append(kartuChannel(c, { bar: "merah", meta: `${namaNegara(c.negara, c.negaraNama)} · ${jumlahSumber(c)} sumber · ${teksKualitas(c)}` }));
  }
  s.append(kisi);
  return s;
}

// MotoGP & SPOTV paling atas; kelompok kosong (tanpa channel dan tanpa YouTube resmi) tidak ditampilkan.
const URUTAN = ["motogp", "spotv", "bola", "bein", "indonesia", "lainnya"];
const posisi = (id) => { const i = URUTAN.indexOf(id); return i < 0 ? 99 : i; };
const TV_GRATIS_MOTOGP = ["Trans7.id"];
let tvGratis = [];

function gambar() {
  const semua = data.channel.filter(cocok);
  const kel = (data.kelompok || [])
    .filter((k) => YT_RESMI[k.id] || k.id === "motogp" || data.channel.some((c) => c.kelompok.includes(k.id)))
    .sort((a, b) => posisi(a.id) - posisi(b.id));
  $("#chipOlahraga").innerHTML = [[SEMUA, "Semua", semua.length], ...kel.map((k) => [k.id, k.nama, semua.filter((c) => c.kelompok.includes(k.id)).length + (YT_RESMI[k.id]?.length || 0)])]
    .map(([id, t, n]) => `<button type="button" class="chip" aria-pressed="${id === pilih}" data-k="${esc(id)}" title="${esc(t)} — ${angka(n)} channel">${esc(t)}</button>`).join("");
  $("#ringkasOlahraga").textContent = `${angka(semua.length)} channel olahraga dari ${angka(new Set(semua.map((c) => c.negara)).size)} negara · siaran langsung`;
  const wadah = $("#barisOlahraga");
  wadah.innerHTML = "";
  const urut = (arr) => [...arr].sort((a, b) => skor(b) - skor(a) || a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));
  for (const k of kel) {
    if (pilih !== SEMUA && pilih !== k.id) continue;
    wadah.append(baris(k, urut(semua.filter((c) => c.kelompok.includes(k.id))), pilih === k.id));
  }
}

export async function mulai() {
  const q = new URLSearchParams(location.search);
  if (q.get("jenis")) pilih = q.get("jenis");
  try {
    [data, tvGratis] = await Promise.all([
      ambilOlahraga(),
      ambilNegara("ID").then((d) => (d.channel || []).filter((c) => TV_GRATIS_MOTOGP.includes(c.id) && bolehTampil(c))).catch(() => []),
    ]);
  } catch (e) {
    $("#barisOlahraga").innerHTML = `<div class="panel" style="padding:32px;text-align:center" role="alert"><h2 class="judul-sub">Daftar olahraga gagal dimuat</h2><p class="ringkas">${esc(e.message)}</p></div>`;
    $("#ringkasOlahraga").textContent = "";
    return;
  }
  const atur = (k) => {
    pilih = k;
    try { const u = new URL(location.href); if (k === SEMUA) u.searchParams.delete("jenis"); else u.searchParams.set("jenis", k); history.replaceState(null, "", u); } catch { /* abaikan */ }
    gambar();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  $("#chipOlahraga").addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (b) atur(b.dataset.k); });
  $("#barisOlahraga").addEventListener("click", (e) => {
    const y = e.target.closest("[data-yt]");
    if (y) { bukaYoutube(YT_RESMI[y.dataset.yt], +y.dataset.i, y.dataset.yt === "spotv" ? "SPOTV — YouTube resmi" : "beIN SPORTS — YouTube resmi"); return; }
    const b = e.target.closest("button[data-k]"); if (b) atur(b.dataset.k);
  });
  let tunda = 0;
  $("#cariOlahraga").addEventListener("input", (e) => { clearTimeout(tunda); tunda = setTimeout(() => { kataCari = e.target.value.trim().toLowerCase(); gambar(); }, 200); });
  document.addEventListener("nusatv:saring", gambar);
  gambar();
}
