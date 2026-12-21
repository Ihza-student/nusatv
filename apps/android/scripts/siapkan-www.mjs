// Menyusun folder www/ untuk dibungkus menjadi aplikasi Android.
//
//   node scripts/siapkan-www.mjs
//
// Isinya sama dengan aplikasi web (../../web) + database channel (../../data).
// Bedanya hanya satu: di Android semua berkas berada di akar aplikasi, jadi
// window.NUSATV_CONFIG.basisData diubah dari ".." menjadi ".".
import { cp, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const sini = path.dirname(fileURLToPath(import.meta.url));
const android = path.resolve(sini, "..");
const akar = path.resolve(android, "..", "..");
const web = path.join(akar, "web");
const data = path.join(akar, "data");
const www = path.join(android, "www");

if (!existsSync(path.join(data, "channels", "index.json"))) {
  console.error("Database channel belum ada. Jalankan dulu: node tools/fetch-channels.mjs");
  process.exit(1);
}

await rm(www, { recursive: true, force: true });
await mkdir(path.join(www, "src"), { recursive: true });

// 1. Halaman HTML + logo.
for (const nama of await readdir(web)) {
  if (nama.endsWith(".html") || nama === "logo.svg") {
    await cp(path.join(web, nama), path.join(www, nama));
  }
}
// 2. Skrip dan gaya.
for (const nama of await readdir(path.join(web, "src"))) {
  if (/\.(js|css)$/.test(nama)) {
    await cp(path.join(web, "src", nama), path.join(www, "src", nama));
  }
}
// 3. Database channel + tema.
await cp(data, path.join(www, "data"), { recursive: true });

// 4. Alamat data untuk Android: semua dari akar aplikasi.
const config = `// Dibuat otomatis oleh scripts/siapkan-www.mjs - jangan diubah manual.
// Di Android, halaman dan data berada di folder yang sama (akar aplikasi).
window.NUSATV_CONFIG = Object.assign(window.NUSATV_CONFIG || {}, {
  basisData: ".",
  // Isi alamat relay di sini kalau relay sudah terbit (lihat tools/proxy/README.md).
  proxy: null,
  // "auto" = hemat kuota, naik sendiri ke Full HD kalau jaringan kuat.
  kualitasAwal: "auto",
});
`;
await writeFile(path.join(www, "src", "config.js"), config, "utf8");

const jumlah = (await readdir(www)).length;
console.log(`www/ siap: ${jumlah} entri di akar + src/ + data/`);
