// Salin berkas ini jadi web/src/config.js kalau relay/proxy sudah siap,
// lalu tambahkan <script src="src/config.js"></script> di index.html sebelum app.js.
//
// proxy: alamat relay yang menerima URL stream sebagai parameter dan meneruskannya.
//        Contoh Cloudflare Worker: https://relay.contoh.id/hls?u=
//        Biarkan null kalau stream mau diambil langsung dari sumbernya.

window.NUSATV_CONFIG = {
  proxy: null,
  kualitasAwal: "auto",
};
