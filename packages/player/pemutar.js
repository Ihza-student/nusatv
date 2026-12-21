// Pemutar HLS bersama: hemat kuota, tetap bisa Full HD, dan pindah sumber otomatis.
//
// Hemat kuota tanpa mengorbankan kualitas:
//  - startLevel -1  : mulai dari bitrate rendah, naik sendiri kalau jaringan kuat
//  - capLevelToPlayerSize : jangan unduh 1080p kalau kotak videonya kecil
//  - maxBufferLength 20s  : tidak menimbun data yang belum tentu ditonton
//
// Butuh hls.js sudah dimuat di halaman (window.Hls).

import { konfigurasi, lewatProxy } from "../core/konfigurasi.js";

const OPSI_HLS = {
  startLevel: -1,
  capLevelToPlayerSize: true,
  maxBufferLength: 20,
  maxMaxBufferLength: 40,
  backBufferLength: 30,
  lowLatencyMode: false,
};

export class Pemutar {
  /**
   * @param {HTMLVideoElement} video
   * @param {(pesan: string, jenis: "info"|"main"|"galat") => void} [lapor]
   */
  constructor(video, lapor = () => {}) {
    this.video = video;
    this.lapor = lapor;
    this.hls = null;
    this.channel = null;
    this.sumberKe = 0;
  }

  get jumlahSumber() {
    return this.channel?.sumber?.length || 0;
  }

  hentikan() {
    if (this.hls) {
      this.hls.destroy();
      this.hls = null;
    }
    this.video.removeAttribute("src");
    this.video.load();
  }

  /** Putar channel. Kalau sumber gagal, otomatis pindah ke sumber berikutnya. */
  putar(channel, indeks = 0) {
    this.channel = channel;
    this.sumberKe = indeks;

    const sumber = channel?.sumber?.[indeks];
    if (!sumber) {
      this.lapor("Semua sumber untuk channel ini sedang tidak bisa dibuka.", "galat");
      return;
    }

    this.lapor(`Menghubungkan… (sumber ${indeks + 1} dari ${this.jumlahSumber})`, "info");
    this.hentikan();

    const url = lewatProxy(sumber.url);
    const v = this.video;

    const gagal = () => {
      if (indeks + 1 < this.jumlahSumber) {
        this.lapor("Sumber ini gagal, pindah ke sumber berikutnya…", "info");
        this.putar(channel, indeks + 1);
      } else {
        this.lapor("Channel ini sedang tidak bisa diputar. Coba lagi nanti.", "galat");
      }
    };

    if (window.Hls && window.Hls.isSupported()) {
      const hls = new window.Hls(OPSI_HLS);
      this.hls = hls;
      hls.loadSource(url);
      hls.attachMedia(v);
      hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
        if (konfigurasi.kualitasAwal !== "auto") this.kunciKualitas(konfigurasi.kualitasAwal);
        this.lapor("Siaran langsung", "main");
        v.play().catch(() => {});
      });
      hls.on(window.Hls.Events.ERROR, (_e, d) => { if (d.fatal) gagal(); });
    } else if (v.canPlayType("application/vnd.apple.mpegurl")) {
      v.src = url;
      v.addEventListener("loadedmetadata", () => {
        this.lapor("Siaran langsung", "main");
        v.play().catch(() => {});
      }, { once: true });
      v.addEventListener("error", gagal, { once: true });
    } else {
      this.lapor("Perangkat ini belum mendukung pemutar HLS.", "galat");
    }
  }

  /** Pindah manual ke sumber berikutnya (tombol "Coba sumber lain"). */
  sumberBerikutnya() {
    if (!this.channel || this.jumlahSumber === 0) return;
    this.putar(this.channel, (this.sumberKe + 1) % this.jumlahSumber);
  }

  /** "auto" | "hemat" | "hd" — mengunci batas tinggi gambar. */
  kunciKualitas(mode) {
    if (!this.hls) return;
    if (mode === "auto") { this.hls.currentLevel = -1; return; }
    const batas = mode === "hemat" ? 480 : 1080;
    const level = this.hls.levels
      .map((l, i) => ({ i, h: l.height || 0 }))
      .filter((l) => l.h <= batas)
      .sort((a, b) => b.h - a.h)[0];
    this.hls.currentLevel = level ? level.i : -1;
  }
}
