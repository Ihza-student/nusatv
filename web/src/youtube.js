// Pemutar YouTube di dalam aplikasi (sematan resmi YouTube): tanpa instal, tanpa browser.
// mode "live"  = siaran langsung kanal saat ini
// mode "video" = video terbaru kanal (highlight, cuplikan pertandingan)

import { $, $$, esc, ikon, bukaDialog } from "./inti.js";

export const sematan = (k) => k.mode === "video"
  ? `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent("UU" + k.id.slice(2))}&autoplay=1&playsinline=1&rel=0&modestbranding=1`
  : `https://www.youtube.com/embed/live_stream?channel=${encodeURIComponent(k.id)}&autoplay=1&playsinline=1&rel=0&modestbranding=1`;

export function bukaYoutube(daftar, awal = 0, judul = "YouTube") {
  const d = bukaDialog(`
    <div class="dialog-isi dialog-yt">
      <div class="dialog-kepala"><h2>${esc(judul)}</h2><button type="button" class="tombol-ikon" data-tutup aria-label="Tutup">${ikon("close")}</button></div>
      <div class="bingkai-yt"><iframe id="ytBingkai" title="Pemutar YouTube" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
      <div class="pilih-yt" role="listbox" aria-label="Pilih kanal">
        ${daftar.map((k, i) => `<button type="button" class="chip" role="option" data-i="${i}" aria-pressed="${i === awal}">${esc(k.nama)}</button>`).join("")}
      </div>
      <p class="ringkas">Kalau tertulis "video tidak tersedia", kanal itu sedang tidak siaran langsung. Pilih kanal lain, atau
        <a class="tautan-live" id="ytPenuh" href="https://www.youtube.com/" target="_blank" rel="noopener">buka di YouTube</a>.</p>
    </div>`);
  const pilih = (i) => {
    const k = daftar[i];
    $("#ytBingkai", d).src = sematan(k);
    $("#ytPenuh", d).href = `https://www.youtube.com/channel/${k.id}${k.mode === "video" ? "/videos" : "/live"}`;
    $$(".pilih-yt .chip", d).forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.i === i)));
  };
  $(".pilih-yt", d).addEventListener("click", (e) => { const b = e.target.closest("[data-i]"); if (b) pilih(+b.dataset.i); });
  d.addEventListener("close", () => { const f = $("#ytBingkai", d); if (f) f.src = "about:blank"; });
  pilih(awal);
  return d;
}
