// NUSA TV relay: satu pintu untuk playlist HLS, segmen video, dan M3U.
//
// Cara pakai:  https://<nama-worker>.<subdomain>.workers.dev/?u=<alamat-asli-yang-di-encode>
// Contoh:      /?u=https%3A%2F%2Fcontoh.tv%2Flive%2Findex.m3u8
//
// Yang dikerjakan:
//  1. Menembus CORS dan campuran http/https (browser mengira semua datang dari domain yang sama).
//  2. Menulis ulang alamat di dalam playlist (.m3u8) supaya segmen juga lewat relay ini.
//  3. Menyimpan segmen di cache Cloudflare (SEGMENT_TTL detik) agar penonton berikutnya
//     tidak perlu menarik data yang sama dari server sumber.
//  4. Meneruskan header Range supaya seek / catch-up tetap jalan.
//
// Variabel lingkungan (opsional, di wrangler.toml [vars]):
//   SEGMENT_TTL  umur cache segmen dalam detik (bawaan 300)
//   ALLOW_HOSTS  daftar host yang boleh dihubungi, dipisah koma. Kosong = semua host http/https.
//   REFERER      nilai header Referer kalau sumber tertentu membutuhkannya.

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Range, Content-Type",
  "Access-Control-Expose-Headers": "Content-Length, Content-Range, Accept-Ranges, Content-Type",
};

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36 NusaTV-Relay/1.0";

function jawabJSON(status, isi) {
  return new Response(JSON.stringify(isi), {
    status,
    headers: { ...CORS, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export function diizinkan(tujuan, env = {}) {
  const daftar = String(env.ALLOW_HOSTS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (!daftar.length) return true;
  const host = tujuan.hostname.toLowerCase();
  return daftar.some((a) => host === a || host.endsWith("." + a));
}

/**
 * Baca paket header sumber dari parameter ?h= (base64url JSON: {r:referer, u:user-agent, o:origin}).
 * Dipakai supaya permintaan ke server sumber membawa Referer/User-Agent yang diminta sumbernya,
 * karena browser tidak mengizinkan halaman web mengubah dua header itu.
 */
export function bacaHeader(permintaan) {
  const mentah = permintaan.searchParams.get("h");
  const kosong = { referer: "", userAgent: "", origin: "", ada: false };
  if (!mentah || mentah.length > 2400) return kosong;
  try {
    const b64 = mentah.replace(/-/g, "+").replace(/_/g, "/");
    const isi = JSON.parse(atob(b64));
    const ambil = (v, n) => (typeof v === "string" && v.trim() && v.length <= n && !/[\r\n]/.test(v) ? v.trim() : "");
    const h = { referer: ambil(isi.r, 500), userAgent: ambil(isi.u, 500), origin: ambil(isi.o, 500) };
    return { ...h, ada: !!(h.referer || h.userAgent || h.origin) };
  } catch {
    return kosong;
  }
}

/** Tulis ulang semua URI di playlist (baris biasa dan atribut URI="...") agar lewat relay. */
export function tulisUlangPlaylist(teks, dasar, origin, env = {}, paketHeader = "") {
  const relay = (alamat) => {
    try {
      const abs = new URL(alamat, dasar);
      if (!/^https?:$/.test(abs.protocol)) return alamat;
      if (!diizinkan(abs, env)) return alamat;
      const ekor = paketHeader ? `&h=${encodeURIComponent(paketHeader)}` : "";
      return `${origin}/?u=${encodeURIComponent(abs.href)}${ekor}`;
    } catch {
      return alamat;
    }
  };
  return teks
    .split(/\r?\n/)
    .map((baris) => {
      const t = baris.trim();
      if (!t) return baris;
      if (t.startsWith("#")) return baris.replace(/URI="([^"]+)"/g, (_m, u) => `URI="${relay(u)}"`);
      return relay(t);
    })
    .join("\n");
}

function headerSegmen(res) {
  const h = new Headers(CORS);
  for (const nama of ["content-type", "content-length", "content-range", "accept-ranges", "last-modified", "etag"]) {
    const nilai = res.headers.get(nama);
    if (nilai) h.set(nama, nilai);
  }
  return h;
}

function alamatRelay(target) {
  return `${target.origin}/?u=${encodeURIComponent(target.href)}`;
}

/**
 * Inti relay. Dipisah supaya bisa diuji di Node (lihat server.mjs) dan dipakai apa adanya di Workers.
 * @param {Request} request
 * @param {Record<string,string>} env
 * @param {{match:Function, put:Function}|null} cache
 */
export async function tangani(request, env = {}, cache = null) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (request.method !== "GET" && request.method !== "HEAD") return jawabJSON(405, { error: "Hanya GET dan HEAD." });

  const alamat = new URL(request.url);
  const target = alamat.searchParams.get("u");
  if (!target) return jawabJSON(400, { error: "Tambahkan ?u=<alamat stream yang di-encode>." });
  const paket = alamat.searchParams.get("h") || "";
  const headerSumber = bacaHeader(alamat);

  let tujuan;
  try {
    tujuan = new URL(target);
  } catch {
    return jawabJSON(400, { error: "Alamat stream tidak valid." });
  }
  if (!/^https?:$/.test(tujuan.protocol)) return jawabJSON(400, { error: "Hanya alamat http atau https." });
  if (!diizinkan(tujuan, env)) return jawabJSON(403, { error: "Host ini tidak ada di daftar ALLOW_HOSTS." });

  const rentang = request.headers.get("Range");
  const ttl = Math.max(0, parseInt(env.SEGMENT_TTL || "300", 10) || 0);
  const kunciCache = new Request(alamatRelay(tujuan), { method: "GET" });

  // 1. Segmen yang sudah pernah diambil: sajikan dari cache.
  if (cache && !rentang && ttl > 0 && request.method === "GET") {
    try {
      const kena = await cache.match(kunciCache);
      if (kena) {
        const h = new Headers(kena.headers);
        for (const [k, v] of Object.entries(CORS)) h.set(k, v);
        h.set("X-Relay-Cache", "HIT");
        return new Response(kena.body, { status: kena.status, headers: h });
      }
    } catch {
      /* cache rusak bukan alasan gagal memutar */
    }
  }

  // 2. Ambil dari sumber. Header dari sumber (Referer/User-Agent/Origin) diutamakan
  //    supaya server yang mewajibkan header tertentu mau melayani permintaan.
  const header = { "User-Agent": headerSumber.userAgent || env.USER_AGENT || UA, Accept: "*/*" };
  if (rentang) header.Range = rentang;
  const referer = headerSumber.referer || env.REFERER;
  if (referer) header.Referer = referer;
  if (headerSumber.origin) header.Origin = headerSumber.origin;

  let res;
  try {
    res = await fetch(tujuan.href, { method: request.method, headers: header, redirect: "follow" });
  } catch (e) {
    return jawabJSON(502, { error: "Sumber tidak bisa dihubungi.", detail: String(e && e.message ? e.message : e) });
  }

  const tipe = (res.headers.get("content-type") || "").toLowerCase();
  const jalur = tujuan.pathname.toLowerCase();
  const mungkinPlaylist =
    tipe.includes("mpegurl") || tipe.includes("x-mpegurl") || jalur.endsWith(".m3u8") || jalur.endsWith(".m3u");

  // 3. Playlist: tulis ulang alamat di dalamnya.
  if (mungkinPlaylist && res.ok && request.method === "GET") {
    const teks = await res.text();
    if (teks.trimStart().startsWith("#EXTM3U") || mungkinPlaylist) {
      const baru = tulisUlangPlaylist(teks, res.url || tujuan.href, alamat.origin, env, paket);
      const h = new Headers(CORS);
      h.set("Content-Type", "application/vnd.apple.mpegurl; charset=utf-8");
      h.set("Cache-Control", "no-store");
      h.set("X-Relay", "NUSA-TV");
      return new Response(baru, { status: 200, headers: h });
    }
  }

  // Playlist yang tidak dikenal dari ekstensi tapi isinya M3U (mis. get.php?type=m3u_plus).
  if (!mungkinPlaylist && res.ok && request.method === "GET" && tipe.startsWith("text/")) {
    const salinan = res.clone();
    const teks = await salinan.text();
    if (teks.trimStart().startsWith("#EXTM3U")) {
      const baru = tulisUlangPlaylist(teks, res.url || tujuan.href, alamat.origin, env, paket);
      const h = new Headers(CORS);
      h.set("Content-Type", "application/vnd.apple.mpegurl; charset=utf-8");
      h.set("Cache-Control", "no-store");
      return new Response(baru, { status: 200, headers: h });
    }
  }

  // 4. Segmen / berkas lain: teruskan apa adanya, simpan ke cache kalau memungkinkan.
  const h = headerSegmen(res);
  if (res.ok && !rentang && ttl > 0 && request.method === "GET" && cache) {
    try {
      const simpanan = new Response(res.clone().body, {
        status: res.status,
        headers: { "Content-Type": res.headers.get("content-type") || "application/octet-stream", "Cache-Control": `public, max-age=${ttl}` },
      });
      await cache.put(kunciCache, simpanan);
      h.set("X-Relay-Cache", "MISS");
    } catch {
      /* kalau body sudah terpakai atau cache menolak, tetap sajikan langsung */
    }
  }
  return new Response(request.method === "HEAD" ? null : res.body, { status: res.status, headers: h });
}

export default {
  async fetch(request, env, ctx) {
    const cache = typeof caches !== "undefined" && caches.default ? caches.default : null;
    const res = await tangani(request, env || {}, cache);
    // Cache API Cloudflare butuh waitUntil untuk penyimpanan yang tidak ditunggu.
    if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(Promise.resolve());
    return res;
  },
};
