// Bangun playlist M3U untuk VLC / aplikasi IPTV dari database channel Devizcomp.
// Header Referer & User-Agent yang diminta server ikut ditulis (#EXTVLCOPT), jadi
// siaran diputar langsung dari perangkat penonton di Indonesia tanpa relay.
// Channel DASH ber-DRM dilewati karena butuh kunci yang tidak ada di database.
//   node tools/buat-m3u-vlc.mjs  ->  web/data/devizcomp.m3u
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const akar = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sumberDb = path.join(akar, "data", "channels", "by-country", "ID.json");
const keluar = path.join(akar, "web", "data", "devizcomp.m3u");
const NAMA_KATEGORI = { news: "Berita", sports: "Olahraga", movies: "Film", kids: "Anak", general: "Umum", religious: "Religi", documentary: "Dokumenter" };

const db = JSON.parse(fs.readFileSync(sumberDb, "utf8"));
const bersih = (s) => String(s || "").replace(/[\r\n",]/g, " ").trim();
const baris = ["#EXTM3U"];
let jumlah = 0;
for (const ch of db.channel) {
  const s = (ch.sumber || []).find((x) => x.manifestType !== "mpd" && !x.drm);
  if (!s) continue;
  const kat = NAMA_KATEGORI[(ch.kategori || [])[0]] || "Umum";
  baris.push(`#EXTINF:-1 tvg-id="${bersih(ch.id)}" tvg-logo="${bersih(ch.logo)}" group-title="${kat}",${bersih(ch.nama)}`);
  if (s.referrer) baris.push(`#EXTVLCOPT:http-referrer=${s.referrer}`);
  if (s.userAgent) baris.push(`#EXTVLCOPT:http-user-agent=${s.userAgent}`);
  baris.push(s.url);
  jumlah++;
}
fs.mkdirSync(path.dirname(keluar), { recursive: true });
fs.writeFileSync(keluar, baris.join("\n") + "\n", "utf8");
console.log(`Playlist VLC: ${jumlah} channel -> ${path.relative(akar, keluar)}`);
