// Devizcomp — ukuran tampilan tetap.
// Dimuat paling awal di <head> setiap halaman (skrip biasa, bukan modul).
//
//  - PC layar lebar (>= 1280 px) dan Smart TV: halaman selalu digambar seperti desain
//    lebar 1440 px, lalu diperbesar/diperkecil merata supaya pas selebar layar.
//    Hasilnya tata letak tidak berubah sendiri, tombol tidak menumpuk, berapa pun
//    skala tampilan Windows (100% / 125% / 150%) atau resolusi TV-nya.
//  - HP, tablet, dan jendela sempit: tata letak menyesuaikan lebar layar (lebar penuh).
//
// Kelas di <html>: "kanvas" (ukuran tetap), "tv" (Smart TV), "hp" (layar sempit).
// Variabel CSS --skala = faktor perbesaran (1 bila tidak diperbesar).
(function () {
  var DESAIN = 1440;     // lebar desain Stitch
  var BATAS_PC = 1280;   // mulai lebar ini dianggap layar PC/TV
  var d = document.documentElement;
  var ua = navigator.userAgent || "";
  var tv = /SMART-?TV|SmartTV|Tizen|Web0S|webOS|NetCast|HbbTV|BRAVIA|Android ?TV|GoogleTV|AFT[A-Z]|CrKey|Roku|VIDAA|Viera|AQUOS|PhilipsTV|Opera TV|NETTV|DTV/i.test(ua);
  var bisaZoom = "zoom" in d.style;

  if (tv) {
    d.classList.add("tv");
    // Browser TV menghormati viewport: tata letak langsung 1440 px, TV yang mengecilkan.
    var m = document.querySelector('meta[name="viewport"]');
    if (m) m.setAttribute("content", "width=" + DESAIN + ", user-scalable=no");
  }

  var skala = 1;
  function ukur() {
    var lebar = window.innerWidth || d.clientWidth || DESAIN;
    var kanvas = tv || lebar >= BATAS_PC;
    d.classList.toggle("kanvas", kanvas);
    d.classList.toggle("hp", !kanvas && lebar < 768);
    var s = 1;
    if (kanvas && bisaZoom) s = Math.round((lebar / DESAIN) * 10000) / 10000;
    if (s !== skala || d.style.zoom === "") {
      skala = s;
      d.style.zoom = s === 1 ? "" : String(s);
      d.style.setProperty("--skala", String(s));
    }
  }
  ukur();
  window.addEventListener("resize", ukur);
  window.addEventListener("orientationchange", ukur);
  // Dipakai skrip lain untuk mengubah koordinat layar (clientX) ke koordinat halaman.
  window.NUSATV_SKALA = function () { return skala || 1; };

  // Dibuka langsung dari file di komputer (klik dua kali): browser memblokir modul & database.
  if (location.protocol === "file:") {
    document.addEventListener("DOMContentLoaded", function () {
      var p = document.createElement("div");
      p.className = "pesan-berkas";
      p.setAttribute("role", "alert");
      p.innerHTML = "<strong>Devizcomp tidak bisa dibuka langsung dari file.</strong> " +
        "Browser memblokir daftar channel kalau halaman dibuka dengan klik dua kali. " +
        "Buka lewat alamat situs GitHub Pages, atau jalankan <code>python main.py</code> di folder web.";
      document.body.insertBefore(p, document.body.firstChild);
    });
  }
})();
