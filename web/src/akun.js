// Akun & pengaturan (desain WEB-04): akun lokal, profil, playlist & sumber cadangan,
// kontrol orang tua, aksesibilitas, perangkat, dan bantuan. Semua tersimpan di perangkat ini.

import {
  $, $$, el, esc, ikon, toast, bukaDialog, angka, waktuLalu, simpan, playlistSaya, urutanSumber, pindahOtomatis,
  orangTua, simpanOrangTua, mintaPin, daftarProfil, profilAktif, inisial, ukuranHuruf, aturUkuran, aturKontras,
  ambilIndeks, ambilNegara, negaraAktif, namaKategori, namaNegara, riwayat, daftarSaya, pasangKepala,
} from "./inti.js";
import { formPlaylist, hapusPlaylist, sinkronkan, teksJenis } from "./playlist.js";

/* ================= Bantuan umum ================= */

const SEMUA_KATEGORI = ["general", "news", "sports", "movies", "series", "kids", "family", "animation", "education", "music",
  "documentary", "religious", "entertainment", "lifestyle", "culture", "legislative", "interactive", "business", "cooking",
  "auto", "classic", "comedy", "outdoor", "relax", "science", "shop", "travel", "weather", "public", "xxx"];

const LABEL_BATAS = { semua: "Semua umur", 7: "7+", 13: "13+", 18: "18+" };
const KET_BATAS = {
  semua: "Hanya channel anak, keluarga, edukasi, dan animasi yang tampil.",
  7: "Channel anak ditambah musik, dokumenter, budaya, kuliner, wisata, dan sains.",
  13: "Semua channel tampil, kecuali konten dewasa.",
  18: "Semua channel tampil, termasuk konten dewasa (kecuali kategori yang Anda blokir).",
};
const LABEL_UKURAN = { normal: "Normal (18px)", besar: "Besar (22px)", ekstra: "Ekstra besar (28px)" };

const tutupHtml = `<button type="button" class="tombol-ikon" data-tutup aria-label="Tutup">${ikon("close")}</button>`;
const pilih = (s) => `[data-id="${CSS.escape(s)}"]`;

/** Gambar ulang lalu kembalikan fokus kalau elemen yang sedang difokus ikut terhapus. */
function jagaFokus(gambar, selektor) {
  const a = document.activeElement;
  gambar();
  if (selektor && (!a || a === document.body || !document.contains(a))) $(selektor)?.focus();
}

function host(url) {
  try { return new URL(url).host; } catch { return url || "alamat tidak tercatat"; }
}

/** Dialog konfirmasi sederhana. Selesai true kalau pengguna menekan tombol ya. */
function konfirmasi(judul, pesan, teksYa) {
  return new Promise((selesai) => {
    let ya = false;
    const d = bukaDialog(`
      <div class="dialog-isi">
        <div class="dialog-kepala"><h2>${esc(judul)}</h2>${tutupHtml}</div>
        <p class="ringkas">${esc(pesan)}</p>
        <div class="baris-aksi" style="justify-content:flex-end">
          <button type="button" class="tombol tombol-sunyi" data-tutup>Batal</button>
          <button type="button" class="tombol tombol-utama" data-ya>${esc(teksYa)}</button>
        </div>
      </div>`, (dlg) => dlg.querySelector(".tombol-sunyi").focus());
    d.querySelector("[data-ya]").addEventListener("click", () => { ya = true; d.close(); });
    d.addEventListener("close", () => selesai(ya));
  });
}

/* PIN: setelah benar sekali, pengaturan terbuka 5 menit supaya tidak ditanya di setiap ketukan. */
let terbukaSampai = 0;
async function izin(judul = "Masukkan PIN untuk mengubah pengaturan") {
  if (!orangTua().pin || Date.now() < terbukaSampai) return true;
  const ok = await mintaPin(judul);
  if (ok) terbukaSampai = Date.now() + 5 * 60000;
  return ok;
}

function segarkanKepala() { pasangKepala({}); }

/* ================= Navigasi samping ================= */

function pasangRel() {
  const tautan = $$("#relAkun a");
  const bagian = tautan.map((a) => document.getElementById(a.dataset.bagian)).filter(Boolean);
  const tandai = (id) => tautan.forEach((a) => (a.dataset.bagian === id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  const terlihat = new Set();
  let kunci = 0;
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entri) => {
      for (const e of entri) { if (e.isIntersecting) terlihat.add(e.target.id); else terlihat.delete(e.target.id); }
      if (Date.now() < kunci) return;
      const pertama = bagian.find((s) => terlihat.has(s.id));
      if (pertama) tandai(pertama.id);
    }, { rootMargin: "-104px 0px -55% 0px" });
    bagian.forEach((s) => io.observe(s));
  }
  const dariHash = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!bagian.some((s) => s.id === id)) return false;
    tandai(id); kunci = Date.now() + 900;
    return true;
  };
  window.addEventListener("hashchange", dariHash);
  tautan.forEach((a) => a.addEventListener("click", () => { tandai(a.dataset.bagian); kunci = Date.now() + 900; }));
  if (!dariHash() && bagian[0]) tandai(bagian[0].id);
}

/* ================= Akun ================= */

function gambarAkun() {
  const akun = simpan.ambil("akun", null);
  const wadah = $("#isiAkun");
  if (akun) {
    const nama = akun.nama || akun.namaPengguna || akun.user || "Pengguna NUSA TV";
    const surel = akun.email || akun.surel || "";
    wadah.innerHTML = `
      <div class="baris-akun">
        <span class="wajah-akun" aria-hidden="true">${esc(inisial(nama))}</span>
        <div class="tumpuk" style="gap:6px">
          <span class="judul-kotak potong">${esc(nama)}</span>
          <span class="ringkas potong">${esc(surel || "Masuk di perangkat ini")}</span>
          <span class="ringkas">Tersimpan di browser ini saja</span>
        </div>
      </div>
      <div class="baris-aksi"><button type="button" class="tombol tombol-sunyi" data-keluar>${ikon("logout")}<span>Keluar</span></button></div>`;
  } else {
    wadah.innerHTML = `
      <div class="baris-akun">
        <span class="wajah-akun" aria-hidden="true">${ikon("person")}</span>
        <div class="tumpuk" style="gap:6px">
          <span class="judul-kotak">Belum masuk</span>
          <span class="ringkas">Masuk supaya nama Anda tampil di aplikasi. Tanpa masuk pun semua fitur tetap bisa dipakai.</span>
        </div>
      </div>
      <div class="baris-aksi"><a class="tombol tombol-utama" href="masuk.html">Masuk</a></div>`;
  }
}

function pasangAkun() {
  gambarAkun();
  $("#isiAkun").addEventListener("click", (e) => {
    if (!e.target.closest("[data-keluar]")) return;
    simpan.hapus("akun");
    jagaFokus(gambarAkun, "#isiAkun a");
    segarkanKepala();
    toast("Anda sudah keluar dari akun di browser ini");
  });
}

/* ================= Profil ================= */

function gambarProfil() {
  const aktif = profilAktif();
  $("#kisiProfil").innerHTML = daftarProfil().map((p) => {
    const on = p.id === aktif?.id;
    return `
      <div class="kartu-profil" data-id="${esc(p.id)}">
        <button type="button" class="ubin-pilih ${p.anak ? "anak" : ""} ${on ? "aktif" : ""}" data-pakai aria-pressed="${on}"
          aria-label="${esc(p.nama)}${p.anak ? ", profil anak" : ""}${on ? ", sedang dipakai" : ", pakai profil ini"}">
          ${p.anak ? `<span class="perisai" aria-hidden="true">${ikon("verified")}</span>` : ""}
          <span class="wajah" aria-hidden="true">${esc(inisial(p.nama))}</span>
          <span class="potong" style="max-width:100%;font-weight:600">${esc(p.nama)}</span>
          ${p.anak ? '<span class="lencana anak">Aman untuk anak</span>' : ""}
          <span class="ringkas ${on ? "status-hijau" : ""}">${on ? "Sedang dipakai" : "Pakai profil ini"}</span>
        </button>
        <div class="aksi-profil">
          <button type="button" class="tombol tombol-hantu" data-ubah aria-label="Ubah profil ${esc(p.nama)}">Ubah</button>
          <button type="button" class="tombol tombol-hantu" data-hapus aria-label="Hapus profil ${esc(p.nama)}">Hapus</button>
        </div>
      </div>`;
  }).join("");
}

function dialogProfil(p) {
  return new Promise((selesai) => {
    let hasil = null;
    const d = bukaDialog(`
      <form class="dialog-isi" method="dialog">
        <div class="dialog-kepala"><h2>${p ? "Ubah profil" : "Tambah profil"}</h2>${tutupHtml}</div>
        <div class="medan"><label for="namaProfil">Nama profil</label>
          <input id="namaProfil" class="masukan" type="text" maxlength="20" autocomplete="off" placeholder="Contoh: Nenek" value="${esc(p?.nama || "")}"></div>
        <label class="centang besar"><input type="checkbox" class="kotak-centang" id="anakProfil" ${p?.anak ? "checked" : ""}>
          <span>Profil anak: hanya channel yang aman untuk anak</span></label>
        <p class="pesan-salah" hidden>Nama profil belum diisi.</p>
        <div class="baris-aksi" style="justify-content:flex-end">
          <button type="button" class="tombol tombol-sunyi" data-tutup>Batal</button>
          <button class="tombol tombol-utama">${p ? "Simpan" : "Tambah profil"}</button>
        </div>
      </form>`, (dlg) => dlg.querySelector("#namaProfil").focus());
    d.querySelector("form").addEventListener("submit", (e) => {
      const nama = d.querySelector("#namaProfil").value.trim();
      if (!nama) { e.preventDefault(); d.querySelector(".pesan-salah").hidden = false; d.querySelector("#namaProfil").focus(); return; }
      hasil = { nama, anak: d.querySelector("#anakProfil").checked };
    });
    d.addEventListener("close", () => selesai(hasil));
  });
}

/** Mengubah profil anak (atau saat sedang di profil anak) butuh PIN. */
async function izinProfil(p) {
  if (!profilAktif()?.anak && !p?.anak) return true;
  return izin("Masukkan PIN untuk mengubah profil anak");
}

function pasangProfil() {
  gambarProfil();
  $("#tambahProfil").addEventListener("click", async () => {
    const daftar = daftarProfil();
    if (daftar.length >= 8) { toast("Maksimal 8 profil. Hapus salah satu profil dulu.", "galat"); return; }
    if (!(await izinProfil(null))) return;
    const h = await dialogProfil(null);
    if (!h) return;
    const baru = { id: "p" + Date.now().toString(36), nama: h.nama, anak: h.anak };
    simpan.taruh("profil", [...daftar, baru]);
    jagaFokus(gambarProfil);
    segarkanKepala();
    $(`${pilih(baru.id)} [data-pakai]`)?.focus();
    toast(`Profil ${baru.nama} ditambahkan`);
  });

  $("#kisiProfil").addEventListener("click", async (e) => {
    const kartu = e.target.closest(".kartu-profil");
    if (!kartu) return;
    const id = kartu.dataset.id;
    const daftar = daftarProfil();
    const p = daftar.find((x) => x.id === id);
    if (!p) return;

    if (e.target.closest("[data-pakai]")) {
      const lama = profilAktif();
      if (lama?.id === id) return;
      if (lama?.anak && !(await mintaPin("Masukkan PIN untuk keluar dari profil anak"))) return;
      simpan.taruh("profilAktif", id);
      jagaFokus(gambarProfil, `${pilih(id)} [data-pakai]`);
      segarkanKepala();
      toast(`Sekarang memakai profil ${p.nama}`);
    } else if (e.target.closest("[data-ubah]")) {
      if (!(await izinProfil(p))) return;
      const h = await dialogProfil(p);
      if (!h) return;
      Object.assign(p, h);
      simpan.taruh("profil", daftar);
      jagaFokus(gambarProfil, `${pilih(id)} [data-ubah]`);
      segarkanKepala();
      toast(`Profil ${p.nama} disimpan`);
    } else if (e.target.closest("[data-hapus]")) {
      if (daftar.length <= 1) { toast("Minimal harus ada satu profil.", "galat"); return; }
      if (!(await izinProfil(p))) return;
      if (!(await konfirmasi(`Hapus profil “${p.nama}”?`, "Profil ini akan hilang dari menu profil di perangkat ini.", "Hapus profil"))) return;
      const sisa = daftar.filter((x) => x.id !== id);
      simpan.taruh("profil", sisa);
      if (!sisa.some((x) => x.id === simpan.ambil("profilAktif", "p1"))) simpan.taruh("profilAktif", sisa[0].id);
      jagaFokus(gambarProfil, "#tambahProfil");
      segarkanKepala();
      toast(`Profil ${p.nama} dihapus`);
    }
  });
}

/* ================= Playlist & sumber ================= */

let indeks = null;          // data/channels/index.json
let indeksGagal = false;
let kontrol = null;         // formulir playlist
const sedangSinkron = new Map(); // id -> persen

function namaSumber(id) {
  if (id === "db") return "Database NUSA TV";
  return playlistSaya().find((p) => p.id === id)?.nama || "Playlist";
}

function statusSumber(id) {
  if (sedangSinkron.has(id)) return { kls: "st-periksa", teks: `Menyinkronkan… ${sedangSinkron.get(id)}%`, pendek: "Memeriksa", warna: "st-periksa" };
  if (id === "db") {
    if (indeksGagal) return { kls: "st-gagal", teks: "Gagal dimuat", pendek: "Gagal", warna: "status-merah" };
    if (!indeks) return { kls: "st-periksa", teks: "Memeriksa…", pendek: "Memeriksa", warna: "st-periksa" };
    return { kls: "st-online", teks: "Aktif", pendek: "Aktif", warna: "status-hijau" };
  }
  const p = playlistSaya().find((x) => x.id === id);
  if (!p || p.status === "gagal") return { kls: "st-gagal", teks: "Gagal dimuat", pendek: "Gagal", warna: "status-merah" };
  if (p.terlaluBesar) return { kls: "st-lambat", teks: "Perlu disinkronkan", pendek: "Sinkronkan", warna: "status-kuning" };
  if (p.status === "lambat") return { kls: "st-lambat", teks: "Respons lambat", pendek: "Lambat", warna: "status-kuning" };
  return { kls: "st-online", teks: "Aktif", pendek: "Aktif", warna: "status-hijau" };
}

const htmlStatus = (st) => `<div class="status-sumber ${st.kls}"><span class="bulatan" aria-hidden="true"></span><span class="angka">${esc(st.teks)}</span></div>`;

function barisDb() {
  const total = indeks ? indeks.totalChannel || (indeks.negara || []).reduce((a, n) => a + (n.jumlah || 0), 0) : null;
  const negara = indeks ? indeks.totalNegara || (indeks.negara || []).length : 0;
  const diperbarui = indeks?.diperbarui ? Date.parse(indeks.diperbarui) : NaN;
  return `
    <div class="baris-sumber" data-id="db" role="listitem">
      <div class="info">
        <div class="kol nama"><span class="potong">Database NUSA TV</span>
          <span class="ket">Bawaan · siaran publik${negara ? ` dari ${angka(negara)} negara` : ""}</span></div>
        ${htmlStatus(statusSumber("db"))}
        <div class="kol"><span class="angka">${total == null ? (indeksGagal ? "Tidak tersedia" : "Memuat…") : `${angka(total)} channel`}</span>
          <span class="ket">${isNaN(diperbarui) ? "Diperbarui otomatis" : `Diperbarui ${waktuLalu(diperbarui)}`}</span></div>
      </div>
      <div class="baris-aksi"><a class="tombol tombol-sunyi" href="channel.html">Lihat channel</a></div>
    </div>`;
}

function barisPlaylist(p) {
  const sibuk = sedangSinkron.has(p.id);
  const asal = p.jenis === "file" ? "diunggah dari file" : host(p.jenis === "xtream" ? p.server : p.url);
  const ket = p.terlaluBesar ? "Terlalu besar untuk disimpan utuh" : p.disinkron ? `Disinkronkan ${waktuLalu(p.disinkron)}` : "Belum disinkronkan";
  return `
    <div class="baris-sumber" data-id="${esc(p.id)}" role="listitem">
      <div class="info">
        <div class="kol nama"><span class="potong">${esc(p.nama)}</span><span class="ket potong">${esc(teksJenis(p))} · ${esc(asal)}</span></div>
        ${htmlStatus(statusSumber(p.id))}
        <div class="kol"><span class="angka ${p.jumlah ? "" : "teks2"}">${angka(p.jumlah)} channel</span><span class="ket">${esc(ket)}</span></div>
      </div>
      <div class="baris-aksi">
        <button type="button" class="tombol ${p.status === "gagal" || p.terlaluBesar ? "tombol-utama" : "tombol-sunyi"}" data-aksi="sinkron"
          ${sibuk ? 'aria-disabled="true"' : ""} aria-label="Sinkronkan ${esc(p.nama)}">Sinkronkan</button>
        <button type="button" class="tombol tombol-sunyi" data-aksi="ubah" aria-label="Ubah ${esc(p.nama)}">Ubah</button>
        <button type="button" class="tombol tombol-sunyi" data-aksi="hapus" aria-label="Hapus ${esc(p.nama)}">Hapus</button>
      </div>
    </div>`;
}

function gambarSumber() {
  const pl = playlistSaya();
  $("#daftarSumber").innerHTML = urutanSumber().map((id) => {
    if (id === "db") return barisDb();
    const p = pl.find((x) => x.id === id);
    return p ? barisPlaylist(p) : "";
  }).join("");
  $("#kosongPlaylist").hidden = pl.length > 0;
}

function gambarUrutan() {
  const ids = urutanSumber();
  $("#urutanSumber").innerHTML = ids.map((id, i) => {
    const st = statusSumber(id);
    const nama = namaSumber(id);
    return `
      <li draggable="true" data-id="${esc(id)}">
        <div class="kiri">
          <span class="pegangan" title="Seret untuk mengubah urutan" aria-hidden="true">${ikon("drag")}</span>
          <span class="teks2 angka">${i + 1}.</span>
          <span class="potong">${esc(nama)}</span>
        </div>
        <div class="kanan">
          <span class="${st.warna}">${esc(st.pendek)}</span>
          <span class="panah-urut">
            <button type="button" data-geser="-1" aria-label="Naikkan ${esc(nama)}" title="Naikkan" ${i === 0 ? "disabled" : ""}>${ikon("up")}</button>
            <button type="button" data-geser="1" aria-label="Turunkan ${esc(nama)}" title="Turunkan" ${i === ids.length - 1 ? "disabled" : ""}>${ikon("down")}</button>
          </span>
        </div>
      </li>`;
  }).join("");
}

function gambarSemuaSumber() { gambarSumber(); gambarUrutan(); }

function simpanUrutan(ids, fokus) {
  simpan.taruh("urutanSumber", ids);
  jagaFokus(gambarSemuaSumber, fokus);
  toast("Urutan sumber disimpan");
}

function aturForm(p) {
  $("#judulForm").textContent = p ? "Ubah playlist" : "Tambah playlist";
  $("#simpanForm").textContent = p ? "Simpan perubahan" : "Simpan playlist";
}

let idUbah = null;          // playlist yang sedang diubah di formulir

function resetForm() {
  kontrol.reset();
  idUbah = null;
  aturForm(null);
}

function isiForm(p) {
  idUbah = p.id;
  kontrol.isi(p);
  $("#akNama").value = p.nama || "";
  aturForm(p);
  $("#akNama").focus({ preventScroll: true });
}

async function sinkronPlaylist(id) {
  const p = playlistSaya().find((x) => x.id === id);
  if (!p || sedangSinkron.has(id)) return;
  if (p.jenis === "file") { toast("Playlist dari file tidak bisa disinkronkan. Tekan Ubah lalu unggah ulang filenya.", "galat"); return; }
  if (p.jenis === "xtream" && !p.sandi) { toast("Kata sandi tidak disimpan. Isi lagi kata sandinya lalu tekan Simpan perubahan.", "galat"); isiForm(p); return; }
  const tombol = `${pilih(id)} [data-aksi="sinkron"]`;
  sedangSinkron.set(id, 0);
  jagaFokus(gambarSemuaSumber, tombol);
  const kemajuan = (x) => {
    sedangSinkron.set(id, Math.round(Math.min(1, x) * 100));
    const teks = `Menyinkronkan… ${sedangSinkron.get(id)}%`;
    const s = $(`#daftarSumber ${pilih(id)} .status-sumber span:last-child`);
    if (s) s.textContent = teks;
  };
  try {
    const baru = await sinkronkan(p, kemajuan);
    toast(`“${p.nama}” selesai disinkronkan: ${angka(baru.jumlah)} channel`);
  } catch (e) {
    const daftar = playlistSaya();
    const x = daftar.find((q) => q.id === id);
    if (x) { x.status = "gagal"; simpan.taruh("playlist", daftar); }
    toast(e.message || "Playlist gagal disinkronkan.", "galat");
  } finally {
    sedangSinkron.delete(id);
    jagaFokus(gambarSemuaSumber, tombol);
  }
}

function pasangSeret(ul) {
  let seret = null;
  ul.addEventListener("dragstart", (e) => {
    seret = e.target.closest("li");
    if (!seret) return;
    seret.classList.add("seret");
    e.dataTransfer.effectAllowed = "move";
    try { e.dataTransfer.setData("text/plain", seret.dataset.id); } catch { /* abaikan */ }
  });
  ul.addEventListener("dragover", (e) => {
    if (!seret) return;
    e.preventDefault();
    const li = e.target.closest("li");
    if (!li || li === seret) return;
    const r = li.getBoundingClientRect();
    li[e.clientY > r.top + r.height / 2 ? "after" : "before"](seret);
  });
  ul.addEventListener("drop", (e) => e.preventDefault());
  ul.addEventListener("dragend", () => {
    if (!seret) return;
    seret.classList.remove("seret");
    seret = null;
    const baru = $$("li", ul).map((li) => li.dataset.id);
    if (baru.join("|") !== urutanSumber().join("|")) simpanUrutan(baru);
    else gambarUrutan();
  });
}

function pasangPlaylist() {
  // formulir tambah / ubah playlist
  const wadah = $("#formPlaylist");
  kontrol = formPlaylist(wadah, {
    awalan: "ak",
    diSurface: true,
    saatMemeriksa: (ya) => {
      $("#tandaPeriksa").hidden = !ya;
      $("#simpanForm").disabled = ya;
      $("#batalForm").disabled = ya;
    },
  });
  wadah.querySelector(".kisi-form")?.prepend(el(`
    <div class="medan" style="grid-column:1/-1"><label for="akNama">Nama playlist</label>
      <input id="akNama" class="masukan di-surface" type="text" maxlength="40" placeholder="Contoh: Server utama" autocomplete="off"></div>`));

  $("#simpanForm").addEventListener("click", async () => {
    const nama = $("#akNama").value.trim();
    const p = await kontrol.simpan();
    if (!p) return;
    if (nama && nama !== p.nama) {
      const daftar = playlistSaya();
      const x = daftar.find((q) => q.id === p.id);
      if (x) { x.nama = nama; simpan.taruh("playlist", daftar); }
    }
    resetForm();
    gambarSemuaSumber();
    $(`#daftarSumber ${pilih(p.id)}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  });
  $("#batalForm").addEventListener("click", () => { resetForm(); $("#akNama").focus(); });
  $("#tambahPlaylist").addEventListener("click", () => {
    resetForm();
    $("#kotakForm").scrollIntoView({ behavior: "smooth", block: "center" });
    $("#akNama").focus({ preventScroll: true });
  });

  // daftar sumber
  $("#daftarSumber").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-aksi]");
    if (!b) return;
    const id = b.closest(".baris-sumber")?.dataset.id;
    const p = playlistSaya().find((x) => x.id === id);
    if (!p) return;
    if (b.dataset.aksi === "sinkron") sinkronPlaylist(id);
    else if (b.dataset.aksi === "ubah") isiForm(p);
    else if (b.dataset.aksi === "hapus") {
      const ya = await konfirmasi(`Hapus playlist “${p.nama}”?`,
        "Channel dari playlist ini tidak akan muncul lagi dan tidak dipakai sebagai sumber cadangan. Tindakan ini tidak bisa dibatalkan.", "Hapus playlist");
      if (!ya) return;
      hapusPlaylist(id);
      if (idUbah === id) resetForm();
      jagaFokus(gambarSemuaSumber, "#tambahPlaylist");
      toast(`Playlist “${p.nama}” dihapus`);
    }
  });

  // urutan cadangan
  const ul = $("#urutanSumber");
  ul.addEventListener("click", (e) => {
    const b = e.target.closest("[data-geser]");
    if (!b || b.disabled) return;
    const id = b.closest("li").dataset.id;
    const ids = urutanSumber();
    const i = ids.indexOf(id);
    const j = i + Number(b.dataset.geser);
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    const arah = b.dataset.geser;
    const ujung = (arah === "-1" && j === 0) || (arah === "1" && j === ids.length - 1);
    simpanUrutan(ids, `#urutanSumber ${pilih(id)} [data-geser="${ujung ? -arah : arah}"]`);
  });
  pasangSeret(ul);

  const saklar = $("#saklarPindah");
  saklar.setAttribute("aria-checked", String(pindahOtomatis()));
  saklar.addEventListener("click", () => {
    const baru = !pindahOtomatis();
    simpan.taruh("pindahOtomatis", baru);
    saklar.setAttribute("aria-checked", String(baru));
    toast(baru ? "Pindah sumber otomatis dinyalakan" : "Pindah sumber otomatis dimatikan. Anda bisa pindah sumber sendiri di pemutar.");
  });

  gambarSemuaSumber();
  ambilIndeks()
    .then((d) => { indeks = d; })
    .catch(() => { indeksGagal = true; })
    .finally(() => jagaFokus(gambarSemuaSumber));
}

/* ================= Kontrol orang tua ================= */

let petaNamaJanji = null;
/** Nama channel untuk daftar blokir: dari riwayat, Daftar Saya, playlist, dan negara aktif. */
function petaNama() {
  if (petaNamaJanji) return petaNamaJanji;
  petaNamaJanji = (async () => {
    const peta = new Map();
    const tambah = (c) => { if (c?.id && !peta.has(c.id)) peta.set(c.id, c); };
    riwayat().forEach(tambah);
    daftarSaya().forEach(tambah);
    for (const p of playlistSaya()) (p.channel || []).forEach(tambah);
    try { ((await ambilNegara(negaraAktif())).channel || []).forEach(tambah); } catch { /* nama tidak ditemukan: tampilkan id */ }
    return peta;
  })();
  return petaNamaJanji;
}

function gambarKategori(o) {
  $("#kategoriBlokir").innerHTML = o.kategoriBlokir.map((k) => `
      <span class="chip di-surface"><span>${esc(namaKategori(k))}</span>
        <button type="button" class="hapus" data-hapus-kat="${esc(k)}" aria-label="Buka blokir kategori ${esc(namaKategori(k))}" title="Buka blokir">${ikon("close")}</button></span>`).join("")
    + `<button type="button" class="chip chip-tambah" id="tambahKategori">${ikon("add")}<span>Tambah kategori</span></button>`;
}

let urutGambarBlokir = 0;
async function gambarBlokir(o) {
  const ke = ++urutGambarBlokir;
  const ids = o.channelBlokir;
  $("#judulBlokir").textContent = `Channel yang diblokir (${angka(ids.length)})`;
  $("#kosongBlokir").hidden = ids.length > 0;
  const ul = $("#daftarBlokir");
  if (!ids.length) { ul.innerHTML = ""; ul.hidden = true; return; }
  const peta = await petaNama();
  if (ke !== urutGambarBlokir) return;
  ul.hidden = false;
  ul.innerHTML = ids.map((id) => {
    const c = peta.get(id);
    const nama = c?.nama || id;
    const ket = c ? namaNegara(c.negara, c.negaraNama) : "Nama tidak ditemukan di negara yang dipilih";
    return `
      <li data-id="${esc(id)}">
        <div class="kiri">${ikon("lock")}
          <div class="tumpuk" style="gap:2px"><span class="potong">${esc(nama)}</span><span class="ringkas potong">${esc(ket)}</span></div>
        </div>
        <button type="button" class="tombol tombol-kedua" data-buka aria-label="Buka blokir ${esc(nama)}">Buka blokir</button>
      </li>`;
  }).join("");
}

async function gambarOrangTua() {
  const o = orangTua();
  $("#saklarKunci").setAttribute("aria-checked", String(!!o.aktif));
  $("#ketKunci").hidden = !!o.aktif;
  const titik = $("#pinTitik");
  titik.innerHTML = [0, 1, 2, 3].map(() => `<span class="${o.pin ? "isi" : ""}"></span>`).join("");
  titik.setAttribute("aria-label", o.pin ? "PIN sudah dipasang, 4 angka disembunyikan" : "Belum ada PIN");
  $("#ketPin").textContent = o.pin ? "PIN sudah dipasang" : "Belum ada PIN. Buat PIN supaya anak tidak bisa mengubah pengaturan ini.";
  $("#ubahPin").textContent = o.pin ? "Ubah PIN" : "Buat PIN";
  $$("#batasUsia [data-batas]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.batas === String(o.batas))));
  $("#ketBatas").textContent = KET_BATAS[o.batas] || "";
  $("#saklarSembunyi").setAttribute("aria-checked", String(!!o.sembunyikan));
  $("#saklarPinMulai").setAttribute("aria-checked", String(!!(o.pin && o.pinSaatMulai)));
  gambarKategori(o);
  await gambarBlokir(o);
}

/** Ubah pengaturan orang tua (minta PIN kalau sudah ada), simpan, lalu gambar ulang. */
async function ubahOrangTua(ubah, pesan) {
  if (!(await izin())) return false;
  const o = orangTua();
  ubah(o);
  simpanOrangTua(o);
  await gambarOrangTua();
  if (pesan) toast(typeof pesan === "function" ? pesan(o) : pesan);
  return true;
}

function dialogPinBaru(adaPin) {
  return new Promise((selesai) => {
    let hasil = null;
    const isian = (id, label) => `<div class="medan"><label for="${id}">${label}</label>
      <input id="${id}" class="masukan masukan-pin angka" type="password" inputmode="numeric" maxlength="4" autocomplete="off" pattern="[0-9]{4}"></div>`;
    const d = bukaDialog(`
      <form class="dialog-isi" method="dialog" novalidate>
        <div class="dialog-kepala"><h2>${adaPin ? "Ubah PIN orang tua" : "Buat PIN orang tua"}</h2>${tutupHtml}</div>
        <p class="ringkas">PIN 4 angka ini diminta setiap kali pengaturan kontrol orang tua diubah. Ingat baik-baik: PIN hanya tersimpan di perangkat ini.</p>
        ${isian("pinBaru", "PIN baru")}
        ${isian("pinUlang", "Ulangi PIN baru")}
        <p class="pesan-salah" hidden></p>
        <div class="baris-aksi" style="justify-content:flex-end">
          ${adaPin ? '<button type="button" class="tombol tombol-hantu" data-hapus-pin style="margin-right:auto">Hapus PIN</button>' : ""}
          <button type="button" class="tombol tombol-sunyi" data-tutup>Batal</button>
          <button class="tombol tombol-utama">Simpan PIN</button>
        </div>
      </form>`, (dlg) => dlg.querySelector("#pinBaru").focus());
    const salah = d.querySelector(".pesan-salah");
    d.querySelectorAll(".masukan-pin").forEach((i) => i.addEventListener("input", () => { i.value = i.value.replace(/\D/g, "").slice(0, 4); }));
    d.querySelector("form").addEventListener("submit", (e) => {
      const a = d.querySelector("#pinBaru").value;
      const b = d.querySelector("#pinUlang").value;
      const tolak = (pesan, fokus) => { e.preventDefault(); salah.textContent = pesan; salah.hidden = false; d.querySelector(fokus).select(); };
      if (!/^\d{4}$/.test(a)) return tolak("PIN harus 4 angka.", "#pinBaru");
      if (a !== b) return tolak("Kedua PIN tidak sama. Ketik ulang PIN yang sama.", "#pinUlang");
      hasil = a;
    });
    d.querySelector("[data-hapus-pin]")?.addEventListener("click", () => { hasil = ""; d.close(); });
    d.addEventListener("close", () => selesai(hasil));
  });
}

/** Buat atau ganti PIN. Selesai true kalau PIN baru tersimpan. */
async function alurPin() {
  const ada = !!orangTua().pin;
  if (ada && !(await mintaPin("Masukkan PIN lama"))) return false;
  const pin = await dialogPinBaru(ada);
  if (pin === null) return false;
  const o = orangTua();
  o.pin = pin || null;
  if (!o.pin) o.pinSaatMulai = false;
  simpanOrangTua(o);
  terbukaSampai = o.pin ? Date.now() + 5 * 60000 : 0;
  try { sessionStorage.setItem("nusatv.pinOk", "1"); } catch { /* abaikan */ }
  await gambarOrangTua();
  toast(!o.pin ? "PIN dihapus. Pengaturan orang tua bisa diubah tanpa PIN." : ada ? "PIN baru disimpan" : "PIN disimpan. Jangan sampai lupa.");
  return !!o.pin;
}

function pasangOrangTua() {
  $("#saklarKunci").addEventListener("click", () => ubahOrangTua((o) => { o.aktif = !o.aktif; },
    (o) => (o.aktif ? (o.pin ? "Kunci orang tua dinyalakan" : "Kunci orang tua dinyalakan. Buat PIN supaya anak tidak bisa mematikannya.") : "Kunci orang tua dimatikan")));

  $("#ubahPin").addEventListener("click", () => alurPin().then(() => $("#ubahPin").focus()));

  $("#batasUsia").addEventListener("click", (e) => {
    const b = e.target.closest("[data-batas]");
    if (!b || b.dataset.batas === String(orangTua().batas)) return;
    const v = b.dataset.batas;
    ubahOrangTua((o) => { o.batas = v; }, `Batas usia diubah ke ${LABEL_BATAS[v]}`);
  });

  $("#kategoriBlokir").addEventListener("click", async (e) => {
    const hapus = e.target.closest("[data-hapus-kat]");
    if (hapus) {
      const k = hapus.dataset.hapusKat;
      const ok = await ubahOrangTua((o) => { o.kategoriBlokir = o.kategoriBlokir.filter((x) => x !== k); }, `Blokir kategori ${namaKategori(k)} dibuka`);
      if (ok) $("#tambahKategori")?.focus();
      return;
    }
    if (!e.target.closest("#tambahKategori")) return;
    if (!(await izin())) return;
    const k = await pilihKategori(orangTua().kategoriBlokir);
    if (!k) { $("#tambahKategori")?.focus(); return; }
    await ubahOrangTua((o) => { if (!o.kategoriBlokir.includes(k)) o.kategoriBlokir = [...o.kategoriBlokir, k]; }, `Kategori ${namaKategori(k)} diblokir`);
    $("#tambahKategori")?.focus();
  });

  $("#daftarBlokir").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-buka]");
    if (!b) return;
    const li = b.closest("li");
    const id = li.dataset.id;
    const nama = li.querySelector(".potong")?.textContent || id;
    const berikut = li.nextElementSibling?.dataset.id || li.previousElementSibling?.dataset.id;
    const ok = await ubahOrangTua((o) => { o.channelBlokir = o.channelBlokir.filter((x) => x !== id); }, `Blokir ${nama} dibuka`);
    if (!ok) return;
    const sasaran = berikut && $(`#daftarBlokir ${pilih(berikut)} [data-buka]`);
    (sasaran || $("#judulBlokir")).focus();
  });

  $("#saklarSembunyi").addEventListener("click", () => ubahOrangTua((o) => { o.sembunyikan = !o.sembunyikan; },
    (o) => (o.sembunyikan ? "Channel yang diblokir disembunyikan" : "Channel yang diblokir tetap tampil dengan tanda gembok")));

  $("#saklarPinMulai").addEventListener("click", async () => {
    if (!orangTua().pin) {
      toast("Buat PIN terlebih dahulu.");
      if (!(await alurPin())) return;
    }
    await ubahOrangTua((o) => { o.pinSaatMulai = !o.pinSaatMulai; },
      (o) => (o.pinSaatMulai ? "PIN akan diminta setiap kali NUSA TV dibuka" : "PIN tidak diminta lagi saat NUSA TV dibuka"));
    try { sessionStorage.setItem("nusatv.pinOk", "1"); } catch { /* abaikan */ }
  });

  document.addEventListener("nusatv:saring", () => { petaNamaJanji = null; });
  gambarOrangTua();
}

function pilihKategori(sudah) {
  return new Promise((selesai) => {
    let hasil = null;
    const sisa = SEMUA_KATEGORI.filter((k) => !sudah.includes(k)).sort((a, b) => namaKategori(a).localeCompare(namaKategori(b), "id"));
    const d = bukaDialog(`
      <div class="dialog-isi">
        <div class="dialog-kepala"><h2>Tambah kategori yang diblokir</h2>${tutupHtml}</div>
        <p class="ringkas">Channel dalam kategori yang dipilih tidak akan tampil di semua profil.</p>
        <div class="pilih-kategori" role="group" aria-label="Pilih kategori">
          ${sisa.map((k) => `<button type="button" class="chip di-surface" data-kat="${esc(k)}">${esc(namaKategori(k))}</button>`).join("")
            || '<p class="ringkas">Semua kategori sudah diblokir.</p>'}
        </div>
        <div class="baris-aksi" style="justify-content:flex-end"><button type="button" class="tombol tombol-sunyi" data-tutup>Batal</button></div>
      </div>`, (dlg) => (dlg.querySelector("[data-kat]") || dlg.querySelector(".tombol-sunyi")).focus());
    d.addEventListener("click", (e) => {
      const b = e.target.closest("[data-kat]");
      if (b) { hasil = b.dataset.kat; d.close(); }
    });
    d.addEventListener("close", () => selesai(hasil));
  });
}

/* ================= Aksesibilitas ================= */

function gambarUkuran() {
  const u = ukuranHuruf();
  $$("#pilihUkuran [data-ukuran]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.ukuran === u)));
  $("#ukuranSekarang").textContent = `Ukuran huruf sekarang: ${LABEL_UKURAN[u] || LABEL_UKURAN.normal}`;
}

function pasangAksesibilitas() {
  gambarUkuran();
  document.addEventListener("nusatv:ukuran", gambarUkuran);
  $("#pilihUkuran").addEventListener("click", (e) => {
    const b = e.target.closest("[data-ukuran]");
    if (!b || b.dataset.ukuran === ukuranHuruf()) return;
    aturUkuran(b.dataset.ukuran);
    b.scrollIntoView({ block: "nearest" });
    toast(`Ukuran huruf: ${LABEL_UKURAN[b.dataset.ukuran]}`);
  });
  const kontras = $("#saklarKontras");
  kontras.setAttribute("aria-checked", String(!!simpan.ambil("kontras", false)));
  kontras.addEventListener("click", () => {
    const baru = kontras.getAttribute("aria-checked") !== "true";
    aturKontras(baru);
    kontras.setAttribute("aria-checked", String(baru));
    toast(baru ? "Kontras tinggi dinyalakan" : "Kontras tinggi dimatikan");
  });
}

/* ================= Perangkat ================= */

function kenaliBrowser() {
  const ua = navigator.userAgent || "";
  let browser = "Browser";
  if (/Edg\//.test(ua)) browser = "Microsoft Edge";
  else if (/OPR\/|Opera/.test(ua)) browser = "Opera";
  else if (/SamsungBrowser/.test(ua)) browser = "Samsung Internet";
  else if (/Firefox\//.test(ua)) browser = "Firefox";
  else if (/Chrome\//.test(ua)) browser = "Google Chrome";
  else if (/Safari\//.test(ua)) browser = "Safari";
  let sistem = "sistem tidak dikenal";
  if (/SMART-TV|SmartTV|Tizen|Web0S|webOS|AFT|BRAVIA/i.test(ua)) sistem = "Smart TV";
  else if (/Windows/.test(ua)) sistem = "Windows";
  else if (/Android/.test(ua)) sistem = "Android";
  else if (/iPhone|iPad|iPod/.test(ua)) sistem = "iPhone / iPad";
  else if (/Mac OS X/.test(ua)) sistem = "macOS";
  else if (/CrOS/.test(ua)) sistem = "ChromeOS";
  else if (/Linux/.test(ua)) sistem = "Linux";
  return { browser, sistem };
}

function ukuranData() {
  let byte = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("nusatv.")) byte += (k.length + (localStorage.getItem(k) || "").length) * 2;
    }
  } catch { /* penyimpanan tidak bisa dibaca */ }
  if (byte < 1024) return "kurang dari 1 KB";
  if (byte < 1024 * 1024) return `${(byte / 1024).toLocaleString("id-ID", { maximumFractionDigits: 0 })} KB`;
  return `${(byte / 1024 / 1024).toLocaleString("id-ID", { maximumFractionDigits: 1 })} MB`;
}

function gambarPerangkat() {
  const { browser, sistem } = kenaliBrowser();
  const online = navigator.onLine !== false;
  $("#daftarPerangkat").innerHTML = `
    <div class="baris-sumber">
      <div class="info">
        <div class="kol nama"><span class="potong">Browser ini</span><span class="ket">${esc(browser)} · ${esc(sistem)}</span></div>
        ${htmlStatus(online ? { kls: "st-online", teks: "Sedang dipakai" } : { kls: "st-lambat", teks: "Sedang offline" })}
        <div class="kol"><span class="angka">Layar ${screen.width} × ${screen.height}</span><span class="ket angka">Data tersimpan ${esc(ukuranData())}</span></div>
      </div>
      <div class="baris-aksi"><button type="button" class="tombol tombol-sunyi" id="hapusData">Hapus data di browser ini</button></div>
    </div>
    <div class="baris-sumber">
      <div class="info">
        <div class="kol nama"><span class="potong">Situs NUSA TV</span><span class="ket">Halaman statis (GitHub Pages)</span></div>
        ${htmlStatus({ kls: "st-online", teks: "Tanpa server akun" })}
        <div class="kol"><span>Pengaturan di perangkat</span><span class="ket">Tidak disinkronkan antar perangkat</span></div>
      </div>
    </div>`;
}

function pasangPerangkat() {
  gambarPerangkat();
  window.addEventListener("online", gambarPerangkat);
  window.addEventListener("offline", gambarPerangkat);
  $("#daftarPerangkat").addEventListener("click", async (e) => {
    if (!e.target.closest("#hapusData")) return;
    if (!(await izin("Masukkan PIN untuk menghapus data"))) return;
    const ya = await konfirmasi("Hapus semua data NUSA TV di browser ini?",
      "Playlist, profil, PIN, Daftar Saya, riwayat tontonan, dan pengaturan tampilan akan dihapus dari browser ini. Tindakan ini tidak bisa dibatalkan.",
      "Hapus semua data");
    if (!ya) return;
    try {
      const kunci = [];
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith("nusatv.")) kunci.push(k); }
      kunci.forEach((k) => localStorage.removeItem(k));
      sessionStorage.removeItem("nusatv.pinOk");
    } catch { /* abaikan */ }
    toast("Semua data di browser ini sudah dihapus");
    setTimeout(() => location.reload(), 800);
  });
}

/* ================= Mulai ================= */

export async function mulai() {
  pasangAkun();
  pasangProfil();
  pasangPlaylist();
  pasangOrangTua();
  pasangAksesibilitas();
  pasangPerangkat();
  pasangRel();
  // Isi panel sudah digambar: geser ulang ke bagian yang diminta di alamat (misal akun.html#orang-tua).
  const id = decodeURIComponent(location.hash.slice(1));
  if (id) requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
}
