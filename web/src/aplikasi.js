// Aplikasi: layanan streaming.
// - YouTube: diputar LANGSUNG di dalam Devizcomp (pemutar sematan resmi YouTube), tanpa instal & tanpa browser.
// - Netflix, Prime Video, Disney+, Vidio, dll. melarang diputar di dalam aplikasi lain (DRM + larangan bingkai),
//   jadi dibuka di aplikasinya sendiri kalau terpasang (APK Android), atau di tab baru.
// Ubin memakai warna dan huruf awal, bukan logo resmi masing-masing merek.

import { $, esc, ikon } from "./inti.js";
import { bukaYoutube as bukaYt } from "./youtube.js";
const bukaYoutube = (i) => bukaYt(YT_LIVE, i, "YouTube — siaran langsung");

export const opsiKepala = {};

// Siaran langsung resmi di YouTube (ID kanal resmi, dicek 21-12-2026).
const YT_LIVE = [
  { nama: "KOMPAS TV", id: "UCneA4BuveCEgJql1m7lwFag" },
  { nama: "tvOne News", id: "UCER4rvDnRBPr_ncYW4UCZjg" },
  { nama: "Metro TV", id: "UCzl0OrB3-ehunyotIQvK77A" },
  { nama: "TVRI Nasional", id: "UCL_VtrkSQF-ErdG_8yanPxQ" },
  { nama: "BeritaSatu", id: "UCo6NXGgBiaXcvdF2vHXGB4A" },
  { nama: "iNews", id: "UC_7n5QZdUIpPc0-C_s9hshg" },
  { nama: "Sindo News TV", id: "UCf6iAiIHYg3SmXLvSwrzYyw" },
  { nama: "IDX Channel", id: "UCQA6NejSxQguRkD3L8eXHzA" },
  { nama: "SPOTV ASIA", id: "UCPI1ABrq09gmRG9QKgB5pIw", mode: "video" },
  { nama: "beIN SPORTS Asia", id: "UCYtNSrfGdXooZYu_hkq18_w", mode: "video" },
];

const APLIKASI = [
  { nama: "YouTube", alamat: "https://www.youtube.com/", warna: "#FF0000", ket: "Diputar di dalam aplikasi", dalam: true },
  { nama: "Netflix", alamat: "https://www.netflix.com/", warna: "#E50914", ket: "Film & serial" },
  { nama: "YouTube Kids", alamat: "https://www.youtubekids.com/", warna: "#FF4E45", ket: "Video aman untuk anak" },
  { nama: "Vidio", alamat: "https://www.vidio.com/", warna: "#E8222B", ket: "TV Indonesia & olahraga" },
  { nama: "Disney+ Hotstar", alamat: "https://www.hotstar.com/id", warna: "#113CCF", ket: "Film & serial" },
  { nama: "Prime Video", alamat: "https://www.primevideo.com/", warna: "#00A8E1", ket: "Film & serial" },
  { nama: "Viu", alamat: "https://www.viu.com/", warna: "#F5B400", ket: "Drama Asia" },
  { nama: "WeTV", alamat: "https://wetv.vip/", warna: "#FF6A00", ket: "Drama Asia" },
  { nama: "iQIYI", alamat: "https://www.iq.com/", warna: "#00CC36", ket: "Drama & anime" },
  { nama: "Vision+", alamat: "https://www.visionplus.id/", warna: "#7B2FF7", ket: "TV & olahraga" },
  { nama: "RCTI+", alamat: "https://www.rctiplus.com/", warna: "#1D4ED8", ket: "TV Indonesia" },
  { nama: "Spotify", alamat: "https://open.spotify.com/", warna: "#1DB954", ket: "Musik & podcast" },
];

export async function mulai() {
  $("#kisiAplikasi").innerHTML = APLIKASI.map((a, i) => {
    const isi = `
      <span class="ubin-aplikasi" style="--warna:${esc(a.warna)}" aria-hidden="true">${esc(a.nama.charAt(0))}</span>
      <span class="tumpuk" style="gap:6px;min-width:0">
        <span class="nama-aplikasi potong">${esc(a.nama)}</span>
        <span class="ringkas potong">${esc(a.ket)}</span>
      </span>
      <span class="buka-aplikasi" aria-hidden="true">${ikon(a.dalam ? "play" : "open_in_new")}</span>`;
    return a.dalam
      ? `<button type="button" class="kartu-aplikasi" data-dalam="${i}" aria-label="Putar ${esc(a.nama)} di dalam aplikasi">${isi}</button>`
      : `<a class="kartu-aplikasi" href="${esc(a.alamat)}" target="_blank" rel="noopener" aria-label="Buka ${esc(a.nama)}">${isi}</a>`;
  }).join("");
  $("#kisiAplikasi").addEventListener("click", (e) => { if (e.target.closest("[data-dalam]")) bukaYoutube(0); });
  if (new URLSearchParams(location.search).get("buka") === "youtube") bukaYoutube(0);
}
