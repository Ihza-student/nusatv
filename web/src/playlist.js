// Playlist milik pengguna: M3U URL, Xtream Codes, atau unggah file .m3u.
// Disimpan di perangkat ini. Channel-nya muncul sebagai "Playlist saya" dan
// dipakai juga sebagai sumber cadangan (failover) untuk channel bernama sama.

import { simpan, playlistSaya, urutanSumber, lewatProxy, esc, ikon, toast, angka, KODE_PLAYLIST } from "./inti.js";

/** Pecah teks M3U menjadi channel berformat database Devizcomp. */
export async function uraiM3U(teks, idPlaylist, kemajuan = () => {}) {
  const baris = String(teks).split(/\r?\n/);
  if (!baris.some((b) => b.startsWith("#EXTINF"))) throw new Error("Isi file bukan playlist M3U yang dikenali.");
  const peta = new Map();
  let info = null;
  for (let i = 0; i < baris.length; i++) {
    const b = baris[i].trim();
    if (b.startsWith("#EXTINF")) {
      const atr = (n) => (new RegExp(`${n}="([^"]*)"`).exec(b) || [])[1] || "";
      const koma = b.lastIndexOf(",");
      info = { nama: (koma >= 0 ? b.slice(koma + 1) : "").trim() || atr("tvg-name") || "Tanpa nama", logo: atr("tvg-logo"), grup: atr("group-title"), tvg: atr("tvg-id") };
    } else if (b && !b.startsWith("#") && info) {
      const kunci = (info.tvg || info.nama).toLowerCase();
      let c = peta.get(kunci);
      if (!c) {
        const kat = info.grup ? [info.grup.toLowerCase().split(/[;|]/)[0].trim()] : [];
        c = { id: `${idPlaylist}:${peta.size + 1}`, nama: info.nama, negara: KODE_PLAYLIST, negaraNama: "Playlist saya", kategori: kat,
          bahasa: [], nsfw: /adult|xxx|18\+/i.test(info.grup), logo: info.logo || null, situs: null, sumber: [], _no: peta.size + 1 };
        peta.set(kunci, c);
      }
      const q = /(\d{3,4})p/i.exec(info.nama);
      c.sumber.push({ url: b, kualitas: q ? `${q[1]}p` : null });
      info = null;
    }
    if (i % 2000 === 0) { kemajuan(i / baris.length); await new Promise((r) => setTimeout(r, 0)); }
  }
  kemajuan(1);
  return [...peta.values()];
}

export function alamatXtream(server, user, sandi) {
  const s = String(server).trim().replace(/\/+$/, "");
  return `${s}/get.php?username=${encodeURIComponent(user)}&password=${encodeURIComponent(sandi)}&type=m3u_plus&output=m3u8`;
}

async function unduhTeks(url) {
  let res;
  const mulai = performance.now();
  try { res = await fetch(lewatProxy(url), { cache: "no-cache" }); } catch {
    throw new Error("Server playlist tidak bisa dihubungi dari browser. Periksa alamatnya, atau pasang relay proxy di pengaturan (src/config.js).");
  }
  if (res.status === 401 || res.status === 403) throw new Error("Server menolak: nama pengguna atau kata sandi salah, atau langganan sudah habis.");
  if (!res.ok) throw new Error(`Server playlist menjawab dengan kesalahan (kode ${res.status}).`);
  return { teks: await res.text(), lama: performance.now() - mulai };
}

/** Ambil & urai playlist lalu kembalikan objek playlist siap simpan. */
export async function siapkanPlaylist(data, kemajuan) {
  const id = data.id || "pl" + Date.now().toString(36);
  let teks, lama = 0;
  if (data.jenis === "file") teks = data.teks;
  else {
    const url = data.jenis === "xtream" ? alamatXtream(data.server, data.user, data.sandi) : data.url;
    ({ teks, lama } = await unduhTeks(url));
  }
  const channel = await uraiM3U(teks, id, kemajuan);
  return {
    id, jenis: data.jenis, nama: data.nama || (data.jenis === "xtream" ? "Server Xtream" : data.jenis === "file" ? data.namaFile || "File playlist" : "Playlist M3U"),
    url: data.jenis === "m3u" ? data.url : null, server: data.server || null, user: data.user || null,
    sandi: data.ingat ? data.sandi || null : null, ingat: !!data.ingat,
    channel, jumlah: channel.length, disinkron: Date.now(), status: lama > 4000 ? "lambat" : "online",
  };
}

export function simpanPlaylist(p) {
  const daftar = playlistSaya().filter((x) => x.id !== p.id);
  daftar.push(p);
  if (!simpan.taruh("playlist", daftar)) {
    // terlalu besar untuk penyimpanan browser: simpan tanpa daftar channel
    const ringan = daftar.map((x) => (x.id === p.id ? { ...x, channel: [], terlaluBesar: true } : x));
    simpan.taruh("playlist", ringan);
    toast("Playlist terlalu besar untuk disimpan utuh di browser ini. Tekan Sinkronkan setiap kali membuka aplikasi.", "galat");
  }
  const u = urutanSumber(); if (!u.includes(p.id)) u.push(p.id); simpan.taruh("urutanSumber", u);
}

export function hapusPlaylist(id) {
  simpan.taruh("playlist", playlistSaya().filter((x) => x.id !== id));
  simpan.taruh("urutanSumber", urutanSumber().filter((x) => x !== id));
}

/** Sinkronkan ulang playlist yang sudah tersimpan. */
export async function sinkronkan(p, kemajuan) {
  if (p.jenis === "file") throw new Error("Playlist dari file tidak bisa disinkronkan. Unggah ulang filenya.");
  if (p.jenis === "xtream" && !p.sandi) throw new Error("Kata sandi tidak disimpan. Tekan Ubah lalu isi kata sandinya lagi.");
  const baru = await siapkanPlaylist({ ...p }, kemajuan);
  simpanPlaylist({ ...baru, id: p.id, nama: p.nama });
  return baru;
}

/**
 * Formulir tambah playlist sesuai desain (tab M3U URL / Xtream Codes / Unggah file).
 * opsi.diSurface: latar isian surface (panel akun) atau elevated (kartu masuk)
 */
export function formPlaylist(wadah, opsi = {}) {
  const kls = opsi.diSurface ? "di-surface" : "";
  let jenis = opsi.jenis || "xtream";
  let ubahId = null;
  wadah.innerHTML = `
    <div class="segmen ${kls}" role="tablist" aria-label="Jenis sumber playlist">
      <button type="button" role="tab" data-jenis="m3u">M3U URL</button>
      <button type="button" role="tab" data-jenis="xtream">Xtream Codes</button>
      <button type="button" role="tab" data-jenis="file">Unggah file</button>
    </div>
    <div class="kisi-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:24px">
      <div class="medan" data-untuk="m3u" style="grid-column:1/-1"><label for="${opsi.awalan}url">Alamat playlist M3U</label>
        <input id="${opsi.awalan}url" class="masukan ${kls}" type="url" placeholder="https://contoh.id/playlist.m3u" autocomplete="off"></div>
      <div class="medan" data-untuk="xtream" style="grid-column:1/-1"><label for="${opsi.awalan}server">Alamat server</label>
        <input id="${opsi.awalan}server" class="masukan ${kls}" type="url" placeholder="https://server-anda.id:8443" autocomplete="off"></div>
      <div class="medan" data-untuk="xtream"><label for="${opsi.awalan}user">Nama pengguna</label>
        <input id="${opsi.awalan}user" class="masukan ${kls}" type="text" autocomplete="username"></div>
      <div class="medan" data-untuk="xtream"><label for="${opsi.awalan}sandi">Kata sandi</label>
        <div class="sandi"><input id="${opsi.awalan}sandi" class="masukan ${kls}" type="password" autocomplete="current-password">
        <button type="button" data-lihat aria-label="Tampilkan kata sandi">${ikon("visibility")}</button></div></div>
      <div class="medan" data-untuk="file" style="grid-column:1/-1"><label for="${opsi.awalan}file">File playlist (.m3u / .m3u8)</label>
        <input id="${opsi.awalan}file" class="masukan ${kls}" type="file" accept=".m3u,.m3u8,audio/x-mpegurl,application/vnd.apple.mpegurl" style="padding-top:14px"></div>
    </div>
    <label class="centang ${opsi.besar ? "besar" : ""}"><input type="checkbox" class="kotak-centang" data-ingat checked><span>Ingat playlist ini</span></label>
    <p class="pesan-salah" data-salah hidden></p>
    <div class="${opsi.kotakProgres ? "kotak kotak-progres" : "medan"}" data-progres hidden>
      <span class="angka" data-teks-progres style="${opsi.kotakProgres ? "font-weight:500" : "font-size:.944rem;color:var(--teks2)"}">Memeriksa playlist… 0%</span>
      <div class="bilah"><div style="width:0%"></div></div>
      <span class="ringkas angka" data-hasil hidden></span>
    </div>`;
  const tab = [...wadah.querySelectorAll("[data-jenis]")];
  const pilihJenis = (j) => {
    jenis = j;
    tab.forEach((b) => b.setAttribute("aria-selected", String(b.dataset.jenis === j)));
    wadah.querySelectorAll("[data-untuk]").forEach((m) => (m.hidden = m.dataset.untuk !== j));
    opsi.saatJenis?.(j);
  };
  tab.forEach((b) => b.addEventListener("click", () => pilihJenis(b.dataset.jenis)));
  pilihJenis(jenis);
  const sandi = wadah.querySelector(`#${opsi.awalan}sandi`);
  wadah.querySelector("[data-lihat]").addEventListener("click", (e) => {
    const lihat = sandi.type === "password";
    sandi.type = lihat ? "text" : "password";
    e.currentTarget.innerHTML = ikon(lihat ? "visibility_off" : "visibility");
    e.currentTarget.setAttribute("aria-label", lihat ? "Sembunyikan kata sandi" : "Tampilkan kata sandi");
  });

  const salah = wadah.querySelector("[data-salah]");
  const progres = wadah.querySelector("[data-progres]");
  const teksProgres = wadah.querySelector("[data-teks-progres]");
  const bilah = progres.querySelector(".bilah > div");
  const hasil = wadah.querySelector("[data-hasil]");
  const nilai = (n) => wadah.querySelector(`#${opsi.awalan}${n}`);

  return {
    get jenis() { return jenis; },
    kosong() {
      if (jenis === "m3u") return !nilai("url").value.trim();
      if (jenis === "xtream") return !nilai("server").value.trim() && !nilai("user").value.trim();
      return !nilai("file").files.length;
    },
    isi(p) {
      ubahId = p.id;
      pilihJenis(p.jenis);
      if (p.url) nilai("url").value = p.url;
      if (p.server) nilai("server").value = p.server;
      if (p.user) nilai("user").value = p.user;
      if (p.sandi) nilai("sandi").value = p.sandi;
      wadah.scrollIntoView({ behavior: "smooth", block: "center" });
    },
    reset() {
      ubahId = null;
      wadah.querySelectorAll("input.masukan").forEach((i) => (i.value = ""));
      salah.hidden = true; progres.hidden = true;
      wadah.querySelectorAll(".masukan.salah").forEach((i) => i.classList.remove("salah"));
    },
    async simpan() {
      salah.hidden = true;
      wadah.querySelectorAll(".masukan.salah").forEach((i) => i.classList.remove("salah"));
      const tandai = (n, pesan) => { nilai(n).classList.add("salah"); salah.textContent = pesan; salah.hidden = false; nilai(n).focus(); return null; };
      const data = { jenis, ingat: wadah.querySelector("[data-ingat]").checked, id: ubahId || undefined };
      if (jenis === "m3u") {
        data.url = nilai("url").value.trim();
        if (!/^https?:\/\/\S+/i.test(data.url)) return tandai("url", "Masukkan alamat playlist yang lengkap, diawali https://");
      } else if (jenis === "xtream") {
        data.server = nilai("server").value.trim(); data.user = nilai("user").value.trim(); data.sandi = nilai("sandi").value;
        if (!/^https?:\/\/\S+/i.test(data.server)) return tandai("server", "Masukkan alamat server yang lengkap, diawali https://");
        if (!data.user) return tandai("user", "Nama pengguna belum diisi.");
        if (!data.sandi) return tandai("sandi", "Kata sandi belum diisi.");
      } else {
        const f = nilai("file").files[0];
        if (!f) return tandai("file", "Pilih file playlist terlebih dahulu.");
        data.teks = await f.text(); data.namaFile = f.name.replace(/\.(m3u8?)$/i, "");
      }
      progres.hidden = false; hasil.hidden = true;
      opsi.saatMemeriksa?.(true);
      const set = (x) => { const p = Math.round(x * 100); teksProgres.textContent = `Memeriksa playlist… ${p}%`; bilah.style.width = p + "%"; };
      set(0.05);
      try {
        const p = await siapkanPlaylist(data, (x) => set(0.1 + x * 0.9));
        const banyak = p.channel.filter((c) => c.sumber.length > 1).length;
        teksProgres.textContent = `Selesai memeriksa ${angka(p.jumlah)} channel… 100%`;
        hasil.textContent = `${angka(p.jumlah)} channel ditemukan · ${angka(banyak)} punya lebih dari satu sumber · ${angka(p.channel.filter((c) => c.nsfw).length)} diblokir`;
        hasil.hidden = false;
        if (!p.jumlah) throw new Error("Playlist kosong: tidak ada channel di dalamnya.");
        const lama = playlistSaya().find((x) => x.id === p.id);
        if (lama) p.nama = lama.nama;
        simpanPlaylist(p);
        toast(`Playlist “${p.nama}” disimpan (${angka(p.jumlah)} channel)`);
        ubahId = null;
        return p;
      } catch (e) {
        progres.hidden = true;
        salah.textContent = e.message; salah.hidden = false;
        return null;
      } finally { opsi.saatMemeriksa?.(false); }
    },
  };
}

export function teksJenis(p) {
  return p.jenis === "xtream" ? "Xtream Codes" : p.jenis === "file" ? "File M3U" : "M3U URL";
}
export { esc };
