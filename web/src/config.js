// Pengaturan situs. Ubah file ini kalau sudah punya relay proxy sendiri.
// Cara memasang relay: lihat tools/proxy/README.md
window.NUSATV_CONFIG = Object.assign(window.NUSATV_CONFIG || {}, {
  // Contoh kalau relay sudah jalan:
  // proxy: "https://relay-nusatv.contoh.workers.dev/?u=",
  proxy: "https://nusatv-relay.devizcomp-tv.workers.dev/?u=",

  // "auto" = hemat kuota, naik sendiri ke Full HD kalau jaringan kuat.
  // "hemat" = kunci maksimal 480p. "hd" = kunci maksimal 1080p.
  kualitasAwal: "auto",
});

