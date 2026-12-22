// Devizcomp — titik masuk semua halaman.
// Setiap halaman HTML memberi tanda <body data-halaman="...">, lalu modul halamannya dimuat.

import { mulaiHalaman } from "./inti.js";

const HALAMAN = {
  beranda: () => import("./beranda.js"),
  langsung: () => import("./langsung.js"),
  channel: () => import("./channel.js"),
  olahraga: () => import("./olahraga.js"),
  aplikasi: () => import("./aplikasi.js"),
  akun: () => import("./akun.js"),
  masuk: () => import("./masuk.js"),
  hilang: null,
};

(async function () {
  const nama = document.body.dataset.halaman;
  const modul = HALAMAN[nama] ? await HALAMAN[nama]() : null;
  await mulaiHalaman(modul?.opsiKepala || {});
  await modul?.mulai?.();
})();
