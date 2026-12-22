// Pemutar HLS: ringan untuk siaran langsung, hemat kuota tapi tetap bisa Full HD, dan pindah sumber otomatis.
//  - startLevel -1          : mulai dari perkiraan bandwidth, naik sendiri kalau jaringan kuat
//  - capLevelToPlayerSize   : tidak mengunduh resolusi lebih besar dari kotak video
//  - maxBufferLength 20     : tidak menimbun data yang belum tentu ditonton
// Butuh hls.js dari CDN (window.Hls). Safari memakai pemutar HLS bawaan.

import { lewatProxy, simpan, pindahOtomatis, urutanSumber, playlistSaya, konfigurasi } from "./inti.js";

const BATAS_WAKTU = 12000;

/* ---------- Setelan ringan untuk siaran langsung ----------
   Tiga wajib (permintaan): startLevel -1, capLevelToPlayerSize true, maxBufferLength 20.
   Sisanya membuat pemutar tidak berat saat sinyal susah:
   - jarak aman 4 potongan dari titik siaran (tidak ngejar "paling live" yang gampang macet)
   - naik kualitas pelan-pelan, turun cepat; mulai dari perkiraan bandwidth yang rendah
   - memori kecil (buffer belakang 10 dtk, batas 30 MB; TV 20 MB) supaya TV/HP tidak tersendat
   - HP & TV tidak mengikuti kerapatan piksel layar (tidak memilih 1080p untuk layar HP kecil)
   - galat jaringan sesaat dicoba ulang di sumber yang sama dulu, tidak langsung ganti sumber */
const kelas = document.documentElement.classList;
export const PLATFORM = kelas.contains("tv") ? "tv" : kelas.contains("kanvas") ? "pc" : "hp";

/** Perkiraan kondisi jaringan dari browser (Chrome/Android/TV Chromium). */
export function jaringanLemah() {
  const c = navigator.connection || {};
  if (c.saveData) return true;
  if (/^(slow-2g|2g|3g)$/.test(c.effectiveType || "")) return true;
  return typeof c.downlink === "number" && c.downlink > 0 && c.downlink < 1.5;
}

export function opsiHls() {
  const lemah = jaringanLemah();
  const o = {
    // --- wajib ---
    startLevel: -1,
    capLevelToPlayerSize: true,
    maxBufferLength: 20,
    // --- siaran langsung stabil ---
    lowLatencyMode: false,
    liveSyncDurationCount: lemah ? 5 : 4,
    liveMaxLatencyDurationCount: 12,
    maxLiveSyncPlaybackRate: 1,
    // --- memori ringan ---
    maxMaxBufferLength: 30,
    backBufferLength: 10,
    maxBufferSize: (PLATFORM === "tv" ? 20 : 30) * 1000 * 1000,
    maxBufferHole: 0.5,
    // --- ABR: mulai rendah, naik pelan, turun cepat ---
    abrEwmaDefaultEstimate: lemah ? 300000 : PLATFORM === "pc" ? 1200000 : 500000,
    abrBandWidthFactor: 0.8,
    abrBandWidthUpFactor: 0.5,
    abrMaxWithRealBitrate: true,
    testBandwidth: true,
    ignoreDevicePixelRatio: PLATFORM !== "pc",
    startFragPrefetch: true,
    enableWorker: true,
    // --- tahan sinyal putus-sambung ---
    manifestLoadingTimeOut: 10000,
    manifestLoadingMaxRetry: 1,
    levelLoadingTimeOut: 10000,
    levelLoadingMaxRetry: 4,
    fragLoadingTimeOut: 20000,
    fragLoadingMaxRetry: 6,
    fragLoadingRetryDelay: 1000,
    fragLoadingMaxRetryTimeout: 8000,
    nudgeMaxRetry: 5,
  };
  return o;
}
export const OPSI_HLS = opsiHls();

/** Tinggi maksimal otomatis saat sinyal lemah (sebelum pengguna memilih sendiri). */
const BATAS_LEMAH = 480;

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
  // Di APK (Capacitor) http diizinkan, jadi alamat asli tidak perlu diubah.
  const apk = !!window.Capacitor?.isNativePlatform?.();
  const amanSaja = location.protocol === "https:" && !konfigurasi.proxy && !apk;
  const berhasil = (simpan.ambil("sumberOk", {}) || {})[ch.id];
  const hasil = daftar.map((s, i) => {
    let url = s.url;
    let naik = false;
    if (amanSaja && /^http:\/\//i.test(url)) { url = "https://" + url.slice(7); naik = true; }
    return { ...s, url, asli: s.url, dinaikkan: naik, _i: i };
  });
  const nilai = (s) => (s.asli === berhasil ? -1 : 0) * 1e6 + (s.dinaikkan ? 1 : 0) * 1e3 + s._i; // _i sudah urut sehat (inti.js)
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

  /** Macet berulang (sinyal susah): turunkan batas kualitas satu tingkat; dilepas lagi setelah 2 menit lancar. */
  catatMacet() {
    const hls = this.hls;
    if (!hls || typeof this.mode === "number") return;
    const kini = Date.now();
    this.macet = (this.macet || []).filter((t) => kini - t < 60000);
    this.macet.push(kini);
    if (this.macet.length < 2) return;
    this.macet = [];
    const sekarang = hls.currentLevel >= 0 ? hls.currentLevel : hls.nextLoadLevel;
    const batas = Math.max(0, (hls.autoLevelCapping >= 0 ? Math.min(hls.autoLevelCapping, sekarang) : sekarang) - 1);
    if (batas === hls.autoLevelCapping) return;
    hls.autoLevelCapping = batas;
    hls.nextLevel = batas;
    this.lapor("sinyal", { pesan: "Sinyal lemah — kualitas diturunkan supaya tidak putus-putus" });
    this.kait.level?.();
    clearTimeout(this.lepasBatas);
    this.lepasBatas = setTimeout(() => { if (this.hls === hls) { this.terapkanMode(); this.kait.level?.(); } }, 120000);
  }

  hentikan() {
    clearTimeout(this.batasWaktu);
    clearTimeout(this.lepasBatas);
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
    const url = lewatProxy(s.url, s);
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
      const H = window.Hls;
      const hls = new H(opsiHls());
      this.hls = hls;
      this.sudahMain = false;
      this.pulih = { jaringan: 0, media: 0 };
      this.macet = [];
      hls.loadSource(url);
      hls.attachMedia(v);
      hls.on(H.Events.MANIFEST_PARSED, () => {
        this.terapkanMode();
        berhasil();
        this.kait.level?.();
      });
      hls.on(H.Events.FRAG_BUFFERED, () => {
        if (!this.sudahMain) { this.sudahMain = true; this.pulih = { jaringan: 0, media: 0 }; }
      });
      hls.on(H.Events.LEVEL_SWITCHED, () => this.kait.level?.());
      hls.on(H.Events.ERROR, (_e, d) => {
        if (!d.fatal) {
          if (d.details === H.ErrorDetails.BUFFER_STALLED_ERROR) this.catatMacet();
          return;
        }
        const kode = d.response?.code || d.networkDetails?.status || 0;
        // Sinyal putus sebentar setelah siaran sudah jalan: sambung ulang sumber yang sama dulu.
        if (this.sudahMain && kode !== 401 && kode !== 403) {
          if (d.type === H.ErrorTypes.NETWORK_ERROR && this.pulih.jaringan < 3) {
            this.pulih.jaringan++;
            this.lapor("sinyal", { pesan: "Sinyal terputus, menyambung ulang…" });
            setTimeout(() => this.hls === hls && hls.startLoad(), 1500 * this.pulih.jaringan);
            return;
          }
          if (d.type === H.ErrorTypes.MEDIA_ERROR && this.pulih.media < 2) {
            this.pulih.media++;
            hls.recoverMediaError();
            return;
          }
        }
        let jenis = "jaringan";
        if (kode === 401 || kode === 403) jenis = "diacak";
        else if (d.type === H.ErrorTypes.MEDIA_ERROR || /codec|incompatible|parsing/i.test(d.details || "")) jenis = "format";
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
    // "auto" di jaringan lemah/hemat data: mulai dibatasi 480p; tetap bisa dipilih Full HD manual.
    // HP/APK: otomatis maksimal 720p (layar kecil tidak butuh 1080p, data jauh lebih ringan).
    const batasAuto = jaringanLemah() ? BATAS_LEMAH : PLATFORM === "hp" ? 720 : 0;
    if (m === "auto" && !batasAuto) { hls.autoLevelCapping = -1; return; }
    const batas = m === "hemat" ? BATAS_LEMAH : m === "auto" ? batasAuto : 1080;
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
