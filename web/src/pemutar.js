// Pemutar HLS: hemat kuota tapi tetap bisa Full HD, dan pindah sumber otomatis.
//  - startLevel -1          : mulai dari perkiraan bandwidth, naik sendiri kalau jaringan kuat
//  - capLevelToPlayerSize   : tidak mengunduh resolusi lebih besar dari kotak video
//  - maxBufferLength 20     : tidak menimbun data yang belum tentu ditonton
// Butuh hls.js dari CDN (window.Hls). Safari memakai pemutar HLS bawaan.

import { lewatProxy, simpan, pindahOtomatis, urutanSumber, playlistSaya, konfigurasi } from "./inti.js";

const BATAS_WAKTU = 12000;

export const OPSI_HLS = {
  startLevel: -1,
  capLevelToPlayerSize: true,
  maxBufferLength: 20,
  maxMaxBufferLength: 40,
  backBufferLength: 30,
  lowLatencyMode: false,
  manifestLoadingTimeOut: 10000,
  manifestLoadingMaxRetry: 1,
  levelLoadingTimeOut: 10000,
  fragLoadingTimeOut: 20000,
};

const normal = (t) => String(t || "").toLowerCase().replace(/\b(hd|fhd|sd|tv)\b/g, "").replace(/[^a-z0-9]/g, "");

/** Sumber channel + sumber cadangan dari playlist pengguna (nama sama), sesuai urutan failover. */
export function sumberGabungan(ch) {
  const hasil = [];
  const pl = playlistSaya();
  const kunci = normal(ch.nama);
  for (const id of urutanSumber()) {
    if (id === "db") { hasil.push(...(ch.sumber || [])); continue; }
    const p = pl.find((x) => x.id === id);
    for (const c of p?.channel || []) if (c.id !== ch.id && normal(c.nama) === kunci) hasil.push(...(c.sumber || []));
  }
  const unik = [];
  for (const s of hasil) if (s?.url && !unik.some((u) => u.url === s.url)) unik.push(s);
  return aturUrutan(ch, unik);
}

/** Halaman https (GitHub Pages) tanpa relay: browser memblokir siaran "http://" (konten campuran).
 *  Jadi alamat http dicoba versi https-nya, dan sumber yang aman dicoba lebih dulu.
 *  Sumber yang terakhir berhasil di perangkat ini selalu dicoba paling awal. */
function aturUrutan(ch, daftar) {
  const amanSaja = location.protocol === "https:" && !konfigurasi.proxy;
  const berhasil = (simpan.ambil("sumberOk", {}) || {})[ch.id];
  const hasil = daftar.map((s, i) => {
    let url = s.url;
    let naik = false;
    if (amanSaja && /^http:\/\//i.test(url)) { url = "https://" + url.slice(7); naik = true; }
    return { ...s, url, asli: s.url, dinaikkan: naik, _i: i };
  });
  const nilai = (s) => (s.asli === berhasil ? -1 : 0) * 1e6 + (s.dinaikkan ? 1 : 0) * 1e3 + s._i;
  return hasil.sort((a, b) => nilai(a) - nilai(b));
}

/** Ingat sumber yang berhasil supaya channel ini lebih cepat terbuka lain kali. */
function ingatSumber(ch, s) {
  if (!ch || !s) return;
  const ok = simpan.ambil("sumberOk", {}) || {};
  ok[ch.id] = s.asli || s.url;
  const kunci = Object.keys(ok);
  if (kunci.length > 400) delete ok[kunci[0]];
  simpan.taruh("sumberOk", ok);
}

export class Pemutar {
  /**
   * @param {HTMLVideoElement} video
   * @param {{ status:(jenis:string, info:object)=>void }} kait
   */
  constructor(video, kait = {}) {
    this.video = video;
    this.kait = kait;
    this.hls = null;
    this.channel = null;
    this.sumber = [];
    this.ke = 0;
    this.kesalahan = [];
    this.mode = simpan.ambil("kualitas", null) || "auto";
  }

  lapor(jenis, info = {}) { this.kait.status?.(jenis, { ke: this.ke, jumlah: this.sumber.length, sumber: this.sumber[this.ke], ...info }); }

  hentikan() {
    clearTimeout(this.batasWaktu);
    if (this.hls) { this.hls.destroy(); this.hls = null; }
    this.video.removeAttribute("src");
    this.video.load();
  }

  putar(channel, ke = 0) {
    this.channel = channel;
    this.sumber = sumberGabungan(channel);
    this.kesalahan = [];
    this.mulaiSumber(ke);
  }

  mulaiSumber(ke) {
    this.ke = ke;
    const s = this.sumber[ke];
    this.hentikan();
    if (!s) { this.gagalTotal(); return; }
    this.lapor("memuat");
    const url = lewatProxy(s.url);
    const v = this.video;
    const jalurBawaan = v.canPlayType("application/vnd.apple.mpegurl");
    // Kalau sumber tidak memberi gambar dalam 12 detik, anggap gagal dan pindah ke sumber berikutnya.
    this.batasWaktu = setTimeout(() => this.gagal("waktu"), BATAS_WAKTU);
    const berhasil = () => {
      clearTimeout(this.batasWaktu);
      ingatSumber(this.channel, s);
      this.lapor("main");
      v.play().catch(() => this.lapor("jeda"));
    };

    if (!/^https?:/i.test(s.url) || /\.(mpd|flv)(\?|$)/i.test(s.url) || /^rtmp|^rtsp/i.test(s.url)) {
      this.gagal("format");
      return;
    }
    if (window.Hls && window.Hls.isSupported()) {
      const hls = new window.Hls(OPSI_HLS);
      this.hls = hls;
      hls.loadSource(url);
      hls.attachMedia(v);
      hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
        this.terapkanMode();
        berhasil();
        this.kait.level?.();
      });
      hls.on(window.Hls.Events.LEVEL_SWITCHED, () => this.kait.level?.());
      hls.on(window.Hls.Events.ERROR, (_e, d) => {
        if (!d.fatal) return;
        const kode = d.response?.code || d.networkDetails?.status || 0;
        let jenis = "jaringan";
        if (kode === 401 || kode === 403) jenis = "diacak";
        else if (d.type === window.Hls.ErrorTypes.MEDIA_ERROR || /codec|incompatible|parsing/i.test(d.details || "")) jenis = "format";
        this.gagal(jenis);
      });
    } else if (jalurBawaan) {
      v.src = url;
      v.addEventListener("loadedmetadata", berhasil, { once: true });
      v.addEventListener("error", () => this.gagal("jaringan"), { once: true });
    } else {
      this.gagal("format");
    }
  }

  gagal(jenis) {
    clearTimeout(this.batasWaktu);
    this.kesalahan.push(jenis);
    if (pindahOtomatis() && this.ke + 1 < this.sumber.length) {
      this.lapor("pindah", { alasan: jenis });
      this.mulaiSumber(this.ke + 1);
    } else if (this.ke + 1 < this.sumber.length) {
      this.hentikan();
      this.lapor("gagal", { alasan: jenis, adaLagi: true });
    } else {
      this.gagalTotal();
    }
  }

  gagalTotal() {
    this.hentikan();
    let alasan = "jaringan";
    if (!navigator.onLine) alasan = "offline";
    else if (this.kesalahan.length && this.kesalahan.every((k) => k === "diacak")) alasan = "diacak";
    else if (this.kesalahan.length && this.kesalahan.every((k) => k === "format")) alasan = "format";
    else if (!this.sumber.length) alasan = "kosong";
    this.lapor("gagal", { alasan, adaLagi: false });
  }

  /** Tombol "Coba sumber lain": putar sumber berikutnya (berputar ke awal). */
  sumberBerikutnya() {
    if (!this.channel || !this.sumber.length) return;
    this.kesalahan = [];
    this.mulaiSumber((this.ke + 1) % this.sumber.length);
  }

  /** "auto" | "hemat" (maks 480p) | "hd" (maks 1080p) | angka indeks level */
  aturMode(mode) {
    this.mode = mode;
    if (typeof mode === "string") simpan.taruh("kualitas", mode);
    this.terapkanMode();
    this.kait.level?.();
  }

  terapkanMode() {
    const hls = this.hls;
    if (!hls) return;
    const m = this.mode;
    if (typeof m === "number") { hls.autoLevelCapping = -1; hls.currentLevel = m; return; }
    hls.currentLevel = -1; // otomatis
    if (m === "auto") { hls.autoLevelCapping = -1; return; }
    const batas = m === "hemat" ? 480 : 1080;
    const cocok = hls.levels.map((l, i) => ({ i, h: l.height || 0 })).filter((l) => l.h && l.h <= batas).sort((a, b) => b.h - a.h)[0];
    hls.autoLevelCapping = cocok ? cocok.i : -1;
  }

  get tinggiSekarang() {
    if (this.hls) {
      const l = this.hls.levels[this.hls.currentLevel] || this.hls.levels[this.hls.nextLoadLevel];
      if (l?.height) return l.height;
    }
    return this.video.videoHeight || 0;
  }

  get tepiLangsung() {
    const v = this.video;
    if (this.hls?.liveSyncPosition) return this.hls.liveSyncPosition;
    if (v.seekable.length) return v.seekable.end(v.seekable.length - 1);
    return v.duration && isFinite(v.duration) ? v.duration : v.currentTime;
  }
}
