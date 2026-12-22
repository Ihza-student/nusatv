// Devizcomp — Masuk & langkah awal (desain WEB-05).
// 1. Masuk (lokal, tanpa server)  2. Pilih profil + kemudahan membaca  3. Tambah playlist (boleh dilewati)
// Lalu panel "Arti pesan di layar dan pemutar" (#status).
// Situs ini statis: akun hanya disimpan di perangkat ini, kata sandi tidak pernah disimpan.

import {
  $, $$, esc, ikon, toast, simpan, bukaDialog, daftarProfil, profilAktif, inisial, mintaPin,
  aturUkuran, ukuranHuruf, aturKontras, ambilIndeks,
} from "./inti.js";
import { formPlaylist } from "./playlist.js";

const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAKS_PROFIL = 8;

/* ---------- bantuan ---------- */

/** Pindah ke kartu langkah (#langkah-1/2/3) lalu fokus judulnya. */
function keLangkah(id) {
  const kartu = document.getElementById(id);
  if (!kartu) return;
  if (location.hash === `#${id}`) kartu.scrollIntoView({ block: "start" });
  else location.hash = id;
  kartu.querySelector(".judul-langkah")?.focus({ preventScroll: true });
}

function namaDariEmail(email) {
  const kata = String(email).split("@")[0].split(/[._+\-\d]+/).filter(Boolean)[0] || "Penonton";
  return kata.charAt(0).toUpperCase() + kata.slice(1);
}

/* ---------- 1. Masuk ---------- */

function pasangMasuk() {
  const form = $("#formMasuk");
  const nama = $("#namaAkun"), email = $("#emailMasuk"), sandi = $("#sandiMasuk");
  const salah = { namaAkun: $("#salahNama"), emailMasuk: $("#salahEmail"), sandiMasuk: $("#salahSandi") };
  let modeBuat = false;

  const bersihkan = (input) => {
    input.classList.remove("salah");
    input.removeAttribute("aria-invalid");
    salah[input.id].hidden = true;
  };
  const tandai = (input, pesan) => {
    input.classList.add("salah");
    input.setAttribute("aria-invalid", "true");
    salah[input.id].textContent = pesan;
    salah[input.id].hidden = false;
  };
  [nama, email, sandi].forEach((i) => i.addEventListener("input", () => bersihkan(i)));

  const gambarStatus = () => {
    const akun = simpan.ambil("akun", null);
    const st = $("#statusAkun");
    st.hidden = !akun;
    st.innerHTML = akun
      ? `Anda sudah masuk sebagai <strong style="color:var(--teks)">${esc(akun.email)}</strong>. Data akun hanya disimpan di perangkat ini.
         <button type="button" class="tombol-tautan" data-keluar style="min-height:auto;padding:0 4px;font-size:inherit">Keluar</button>`
      : "";
  };
  $("#statusAkun").addEventListener("click", (e) => {
    if (!e.target.closest("[data-keluar]")) return;
    simpan.hapus("akun");
    toast("Anda sudah keluar");
    gambarStatus();
    email.focus();
  });

  const gambarMode = () => {
    $("#medanNama").hidden = !modeBuat;
    $("#judulMasuk").textContent = modeBuat ? "Buat akun baru" : "Selamat datang kembali";
    $("#tombolMasuk").textContent = modeBuat ? "Buat akun" : "Masuk";
    $("#lupaSandi").hidden = modeBuat;
    sandi.setAttribute("autocomplete", modeBuat ? "new-password" : "current-password");
    $("#kakiMasuk").innerHTML = modeBuat
      ? 'Sudah punya akun? <button type="button" data-alih-mode>Masuk</button>'
      : 'Baru di sini? <button type="button" data-alih-mode>Buat akun</button>';
    if (!modeBuat) bersihkan(nama);
  };
  $("#kakiMasuk").addEventListener("click", (e) => {
    if (!e.target.closest("[data-alih-mode], #alihMode")) return;
    modeBuat = !modeBuat;
    gambarMode();
    (modeBuat ? nama : email).focus();
  });

  // isi awal
  const akun = simpan.ambil("akun", null);
  email.value = simpan.ambil("emailIngat", "") || akun?.email || "";
  gambarStatus();

  // tampilkan / sembunyikan kata sandi
  $("#lihatSandi").addEventListener("click", (e) => {
    const lihat = sandi.type === "password";
    sandi.type = lihat ? "text" : "password";
    e.currentTarget.innerHTML = ikon(lihat ? "visibility_off" : "visibility");
    e.currentTarget.setAttribute("aria-label", lihat ? "Sembunyikan kata sandi" : "Tampilkan kata sandi");
  });

  $("#lupaSandi").addEventListener("click", () => {
    const d = bukaDialog(`
      <div class="dialog-isi">
        <div class="dialog-kepala"><h2>Lupa kata sandi?</h2><button type="button" class="tombol-ikon" data-tutup aria-label="Tutup">${ikon("close")}</button></div>
        <p class="ringkas">Devizcomp versi web belum memakai server akun. Email Anda hanya disimpan di perangkat ini, dan kata sandi tidak disimpan di mana pun.</p>
        <p class="ringkas">Jadi cukup masuk lagi dengan email yang sama dan kata sandi baru (minimal 6 karakter). Profil, Daftar Saya, dan playlist Anda tetap ada.</p>
        <div class="baris-aksi" style="justify-content:flex-end"><button type="button" class="tombol tombol-utama" data-tutup>Mengerti</button></div>
      </div>`);
    d.addEventListener("close", () => { sandi.value = ""; sandi.focus(); });
  });

  $("#tanpaAkun").addEventListener("click", () => {
    toast("Tanpa akun pun semua fitur bisa dipakai. Anda bisa masuk kapan saja dari menu profil.");
    keLangkah("langkah-2");
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    [nama, email, sandi].forEach(bersihkan);
    const vNama = nama.value.trim(), vEmail = email.value.trim(), vSandi = sandi.value;
    const galat = [];
    if (modeBuat && !vNama) { tandai(nama, "Nama belum diisi"); galat.push(nama); }
    if (!vEmail) { tandai(email, "Email belum diisi"); galat.push(email); }
    else if (!POLA_EMAIL.test(vEmail)) { tandai(email, "Format email tidak valid"); galat.push(email); }
    if (!vSandi) { tandai(sandi, "Kata sandi belum diisi"); galat.push(sandi); }
    else if (vSandi.length < 6) { tandai(sandi, "Kata sandi minimal 6 karakter"); galat.push(sandi); }
    if (galat.length) { galat[0].focus(); return; }

    // Tidak ada server: simpan nama & email di perangkat ini saja (kata sandi dibuang).
    const lama = simpan.ambil("akun", null);
    const namaAkhir = modeBuat ? vNama : (lama?.email === vEmail && lama?.nama) || namaDariEmail(vEmail);
    simpan.taruh("akun", { nama: namaAkhir, email: vEmail, sejak: Date.now() });
    if ($("#ingatSaya").checked) simpan.taruh("emailIngat", vEmail); else simpan.hapus("emailIngat");
    sandi.value = "";
    sandi.type = "password";
    $("#lihatSandi").innerHTML = ikon("visibility");
    $("#lihatSandi").setAttribute("aria-label", "Tampilkan kata sandi");
    toast(modeBuat ? `Akun dibuat. Selamat datang, ${namaAkhir}!` : `Selamat datang, ${namaAkhir}! Anda sudah masuk.`);
    modeBuat = false;
    gambarMode();
    gambarStatus();
    keLangkah("langkah-2");
  });
}

/* ---------- 2. Profil & kemudahan membaca ---------- */

function gambarProfil() {
  const aktif = profilAktif();
  const daftar = daftarProfil();
  $("#kisiProfil").innerHTML = daftar.map((p) => {
    const pilih = p.id === aktif?.id;
    return `
    <button type="button" class="ubin-pilih ${p.anak ? "anak" : ""} ${pilih ? "aktif" : ""}" data-profil="${esc(p.id)}" aria-pressed="${pilih}">
      ${p.anak ? `<span class="perisai" title="Aman untuk anak">${ikon("verified")}</span>` : ""}
      <span class="wajah" aria-hidden="true">${esc(inisial(p.nama))}</span>
      <span>${esc(p.nama)}${p.anak ? '<span class="sr"> (aman untuk anak)</span>' : ""}</span>
    </button>`;
  }).join("") + (daftar.length < MAKS_PROFIL
    ? `<button type="button" class="ubin-tambah" data-tambah-profil>${ikon("add")}<span>Tambah profil</span></button>`
    : "");
}

function dialogTambahProfil() {
  const d = bukaDialog(`
    <form class="dialog-isi" method="dialog" novalidate>
      <div class="dialog-kepala"><h2>Tambah profil</h2><button type="button" class="tombol-ikon" data-tutup aria-label="Tutup">${ikon("close")}</button></div>
      <div class="medan"><label for="namaProfilBaru">Nama profil</label>
        <input id="namaProfilBaru" class="masukan" maxlength="20" autocomplete="off" placeholder="Misalnya: Nenek" aria-describedby="salahProfilBaru"></div>
      <label class="centang besar"><input type="checkbox" class="kotak-centang" id="profilAnakBaru"><span>Profil anak — hanya menampilkan tayangan aman untuk anak</span></label>
      <p class="pesan-salah" id="salahProfilBaru" hidden></p>
      <div class="baris-aksi" style="justify-content:flex-end">
        <button type="button" class="tombol tombol-sunyi" data-tutup>Batal</button>
        <button type="submit" class="tombol tombol-utama">Simpan profil</button>
      </div>
    </form>`, (x) => x.querySelector("#namaProfilBaru").focus());
  const input = d.querySelector("#namaProfilBaru");
  const salah = d.querySelector("#salahProfilBaru");
  input.addEventListener("input", () => { salah.hidden = true; input.classList.remove("salah"); });
  d.querySelector("form").addEventListener("submit", (e) => {
    const nama = input.value.trim();
    const daftar = daftarProfil();
    const gagal = !nama ? "Nama profil belum diisi"
      : daftar.some((p) => p.nama.toLowerCase() === nama.toLowerCase()) ? "Nama itu sudah dipakai profil lain"
      : daftar.length >= MAKS_PROFIL ? `Maksimal ${MAKS_PROFIL} profil` : "";
    if (gagal) {
      e.preventDefault();
      salah.textContent = gagal; salah.hidden = false;
      input.classList.add("salah"); input.focus();
      return;
    }
    daftar.push({ id: "p" + Date.now().toString(36), nama, anak: d.querySelector("#profilAnakBaru").checked });
    simpan.taruh("profil", daftar);
    toast(`Profil ${nama} ditambahkan`);
    gambarProfil();
  });
}

function pasangProfil() {
  gambarProfil();
  $("#kisiProfil").addEventListener("click", async (e) => {
    if (e.target.closest("[data-tambah-profil]")) { dialogTambahProfil(); return; }
    const b = e.target.closest("[data-profil]");
    if (!b) return;
    const lama = profilAktif();
    const id = b.dataset.profil;
    if (lama?.anak && lama.id !== id && !(await mintaPin("Masukkan PIN untuk keluar dari profil anak"))) return;
    simpan.taruh("profilAktif", id);
    const p = daftarProfil().find((x) => x.id === id);
    gambarProfil();
    $(`#kisiProfil [data-profil="${CSS.escape(id)}"]`)?.focus();
    toast(p?.anak ? `Profil ${p.nama} dipilih. Hanya tayangan aman untuk anak yang tampil.` : `Profil ${p?.nama || ""} dipilih`);
  });
}

function pasangAkses() {
  const grup = $("#pilihUkuran");
  const tombol = $$("[data-ukuran]", grup);
  const gambarUkuran = (u = ukuranHuruf()) => tombol.forEach((b) => {
    const pilih = b.dataset.ukuran === u;
    b.setAttribute("aria-checked", String(pilih));
    b.tabIndex = pilih ? 0 : -1;
  });
  gambarUkuran();
  grup.addEventListener("click", (e) => {
    const b = e.target.closest("[data-ukuran]");
    if (b) aturUkuran(b.dataset.ukuran);
  });
  grup.addEventListener("keydown", (e) => {
    const maju = e.key === "ArrowRight" || e.key === "ArrowDown";
    const mundur = e.key === "ArrowLeft" || e.key === "ArrowUp";
    if (!maju && !mundur) return;
    e.preventDefault();
    const i = tombol.findIndex((b) => b.dataset.ukuran === ukuranHuruf());
    const b = tombol[(i + (maju ? 1 : -1) + tombol.length) % tombol.length];
    aturUkuran(b.dataset.ukuran);
    b.focus();
  });
  document.addEventListener("nusatv:ukuran", (e) => gambarUkuran(e.detail));

  const k = $("#saklarKontras");
  k.setAttribute("aria-checked", String(!!simpan.ambil("kontras", false)));
  k.addEventListener("click", () => {
    const aktif = k.getAttribute("aria-checked") !== "true";
    aturKontras(aktif);
    k.setAttribute("aria-checked", String(aktif));
  });
}

/* ---------- 3. Playlist (boleh dilewati) ---------- */

function pasangPlaylist() {
  const mulaiBtn = $("#mulaiNonton");
  const lewati = $("#lewatiPlaylist");
  const isiAsli = mulaiBtn.innerHTML;
  const form = formPlaylist($("#formPlaylistMasuk"), {
    awalan: "mp-", besar: true, kotakProgres: true,
    saatMemeriksa: (sibuk) => {
      mulaiBtn.disabled = sibuk;
      mulaiBtn.innerHTML = sibuk ? "<span>Memeriksa playlist…</span>" : isiAsli;
      if (sibuk) lewati.setAttribute("aria-disabled", "true"); else lewati.removeAttribute("aria-disabled");
    },
  });
  mulaiBtn.addEventListener("click", async () => {
    if (form.kosong()) { keLangkah("langkah-3"); return; }
    const p = await form.simpan();
    if (p) setTimeout(() => keLangkah("langkah-3"), 900);
  });
  lewati.addEventListener("click", () => { if (lewati.getAttribute("aria-disabled") !== "true") keLangkah("langkah-3"); });
}

/* ---------- Panel status ---------- */

function pasangStatus() {
  $("#status").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-aksi]");
    if (!b) return;
    if (b.dataset.aksi === "sumber-lain") {
      toast("Saat menonton, tombol ini langsung memutar sumber cadangan berikutnya untuk channel yang sama.");
    } else if (b.dataset.aksi === "coba-lagi") {
      if (!navigator.onLine) { toast("Masih offline. Periksa Wi-Fi atau data seluler Anda.", "galat"); return; }
      b.disabled = true;
      b.textContent = "Memeriksa koneksi…";
      try {
        await ambilIndeks({ segar: true });
        toast("Koneksi tersambung. Daftar channel berhasil dimuat.");
      } catch {
        toast("Server belum bisa dihubungi. Coba lagi sebentar lagi.", "galat");
      } finally {
        b.disabled = false;
        b.textContent = "Coba lagi";
      }
    }
  });
}

/* ---------- Mulai ---------- */

export async function mulai() {
  pasangMasuk();
  pasangProfil();
  pasangAkses();
  pasangPlaylist();
  pasangStatus();

  // Isi kartu dimuat setelah halaman tampil: ulangi lompatan ke #langkah-N / #profil / #status.
  const tujuan = decodeURIComponent(location.hash.slice(1));
  if (tujuan && document.getElementById(tujuan)) {
    document.getElementById(tujuan).scrollIntoView({ block: "start" });
    const kartu = document.getElementById(tujuan).closest(".kartu-langkah");
    kartu?.querySelector(".judul-langkah")?.focus({ preventScroll: true });
  }
}
