// NUSA TV - web client
// Database channel diambil dari folder /data yang ikut dipublikasikan ke GitHub Pages.

const DATA = "data/channels";
const el = (id) => document.getElementById(id);

const state = {
  negara: "ID",
  daftar: [],
  tersaring: [],
  aktif: null,
  sumberKe: 0,
  hls: null,
};

// ---------- proxy / hemat kuota ----------
// Diisi lewat web/src/config.js kalau sudah ada relay sendiri.
// Tanpa proxy, stream diambil langsung dari sumbernya.
const config = window.NUSATV_CONFIG || { proxy: null, kualitasAwal: "auto" };
const lewatProxy = (url) => (config.proxy ? config.proxy + encodeURIComponent(url) : url);

// ---------- memuat data ----------
async function muatIndeks() {
  const r = await fetch(`${DATA}/index.json`);
  if (!r.ok) throw new Error("Daftar negara tidak bisa dimuat");
  return r.json();
}

async function muatNegara(kode) {
  const r = await fetch(`${DATA}/by-country/${kode}.json`);
  if (!r.ok) throw new Error(`Channel ${kode} tidak bisa dimuat`);
  const j = await r.json();
  return j.channel || [];
}

// ---------- tampilan ----------
function gambarDaftar() {
  const ul = el("daftar");
  ul.textContent = "";
  const potong = state.tersaring.slice(0, 300);

  for (const c of potong) {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.className = "kartu";
    b.type = "button";

    if (c.logo) {
      const img = document.createElement("img");
      img.src = c.logo;
      img.alt = "";
      img.loading = "lazy";
      img.onerror = () => img.remove();
      b.append(img);
    }
    const nama = document.createElement("span");
    nama.className = "nama";
    nama.textContent = c.nama;
    const meta = document.createElement("span");
    meta.className = "meta";
    const kat = (c.kategori || []).join(", ");
    meta.textContent = [c.negaraNama, kat].filter(Boolean).join(" · ") || c.negara;

    b.append(nama, meta);
    b.addEventListener("click", () => putar(c));
    li.append(b);
    ul.append(li);
  }

  el("hitung").textContent =
    state.tersaring.length > potong.length
      ? `${potong.length} dari ${state.tersaring.length} channel ditampilkan`
      : `${state.tersaring.length} channel`;
  el("kosong").hidden = state.tersaring.length > 0;
}

function saring() {
  const q = el("cari").value.trim().toLowerCase();
  state.tersaring = q
    ? state.daftar.filter((c) => c.nama.toLowerCase().includes(q) || (c.kategori || []).join(" ").includes(q))
    : state.daftar;
  gambarDaftar();
}

// ---------- pemutar ----------
function hentikan() {
  if (state.hls) {
    state.hls.destroy();
    state.hls = null;
  }
  const v = el("video");
  v.removeAttribute("src");
  v.load();
}

function putar(channel, indeksSumber = 0) {
  state.aktif = channel;
  state.sumberKe = indeksSumber;

  const sumber = channel.sumber?.[indeksSumber];
  el("panggung").hidden = false;
  el("judulMain").textContent = channel.nama;

  if (!sumber) {
    el("statusMain").textContent = "Semua sumber untuk channel ini sedang tidak bisa dibuka.";
    return;
  }

  el("statusMain").textContent = `Menghubungkan… (sumber ${indeksSumber + 1} dari ${channel.sumber.length})`;
  hentikan();

  const v = el("video");
  const url = lewatProxy(sumber.url);

  const gagal = () => {
    if (indeksSumber + 1 < channel.sumber.length) {
      el("statusMain").textContent = "Sumber ini gagal, pindah ke sumber berikutnya…";
      putar(channel, indeksSumber + 1);
    } else {
      el("statusMain").textContent = "Channel ini sedang tidak bisa diputar. Coba lagi nanti.";
    }
  };

  if (window.Hls && window.Hls.isSupported()) {
    // startLevel -1 = adaptif: mulai rendah, naik ke HD kalau jaringan kuat (hemat kuota)
    const hls = new window.Hls({ startLevel: -1, capLevelToPlayerSize: true, maxBufferLength: 20 });
    state.hls = hls;
    hls.loadSource(url);
    hls.attachMedia(v);
    hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
      el("statusMain").textContent = "Siaran langsung";
      v.play().catch(() => {});
    });
    hls.on(window.Hls.Events.ERROR, (_e, d) => { if (d.fatal) gagal(); });
  } else if (v.canPlayType("application/vnd.apple.mpegurl")) {
    v.src = url;
    v.addEventListener("loadedmetadata", () => { el("statusMain").textContent = "Siaran langsung"; v.play().catch(() => {}); }, { once: true });
    v.addEventListener("error", gagal, { once: true });
  } else {
    el("statusMain").textContent = "Browser ini belum mendukung pemutar HLS.";
  }
}

// ---------- mulai ----------
(async function mulai() {
  try {
    const indeks = await muatIndeks();
    const sel = el("negara");
    for (const n of indeks.negara) {
      const o = document.createElement("option");
      o.value = n.negara;
      o.textContent = `${n.nama} (${n.jumlah})`;
      sel.append(o);
    }
    sel.value = state.negara;
    sel.addEventListener("change", async () => {
      state.negara = sel.value;
      el("judulDaftar").textContent = `Channel ${sel.options[sel.selectedIndex].textContent.replace(/\s*\(\d+\)$/, "")}`;
      el("hitung").textContent = "memuat…";
      state.daftar = await muatNegara(state.negara);
      saring();
    });

    state.daftar = await muatNegara(state.negara);
    saring();
  } catch (e) {
    el("hitung").textContent = `Gagal memuat daftar channel: ${e.message}`;
  }

  el("cari").addEventListener("input", saring);
  el("tutup").addEventListener("click", () => { hentikan(); el("panggung").hidden = true; });
  el("sumberBerikutnya").addEventListener("click", () => {
    if (state.aktif) putar(state.aktif, (state.sumberKe + 1) % state.aktif.sumber.length);
  });
  el("tombolBesar").addEventListener("click", (ev) => {
    const on = document.documentElement.dataset.besar === "1";
    document.documentElement.dataset.besar = on ? "0" : "1";
    ev.currentTarget.setAttribute("aria-pressed", String(!on));
  });
})();
