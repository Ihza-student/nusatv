// Konfigurasi bersama semua platform (web, Smart TV, Android, desktop).
// Nilai bawaan bisa ditimpa lewat window.NUSATV_CONFIG sebelum skrip ini dimuat.

const bawaan = {
  // Alamat database online. Kosong = pakai folder "data/" di samping aplikasi.
  basisData: "",
  // Alamat proxy relay. null = streaming langsung ke sumber.
  // Contoh: "https://relay.contoh.workers.dev/?u="
  proxy: null,
  // "auto" = hemat kuota, naik ke Full HD kalau jaringan kuat.
  kualitasAwal: "auto",
  // Batas kartu yang digambar sekaligus supaya perangkat lemah tidak berat.
  batasKartu: 300,
};

const dariHalaman =
  (typeof window !== "undefined" && window.NUSATV_CONFIG) || {};

export const konfigurasi = { ...bawaan, ...dariHalaman };

/** Gabungkan path ke basis database. */
export function alamatData(path) {
  const basis = konfigurasi.basisData.replace(/\/+$/, "");
  const bersih = String(path).replace(/^\/+/, "");
  return basis ? `${basis}/${bersih}` : bersih;
}

/** Bungkus URL stream lewat proxy kalau proxy diaktifkan. */
export function lewatProxy(url) {
  if (!konfigurasi.proxy) return url;
  return konfigurasi.proxy + encodeURIComponent(url);
}
