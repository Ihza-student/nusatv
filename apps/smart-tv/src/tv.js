/* NUSA TV · Smart TV
   Statis murni (tanpa server, tanpa bundler). Ditulis dengan JavaScript yang
   aman untuk peramban TV lama (Tizen, webOS, Android TV): tanpa modul,
   tanpa async/await, tanpa optional chaining.

   Data:  ../../data/channels/index.json  · ../../data/channels/by-country/KODE.json
   Tema:  ../../data/schema/tema.json (bagian platform "smart-tv")              */
(function () {
  'use strict';

  /* ================================================================ Dasar */
  var K = Object.assign({ basisData: '../..', proxy: null, kualitasAwal: 'auto' }, window.NUSATV_CONFIG || {});
  var doc = document;
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  var PETA_ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return PETA_ESC[c]; }); }
  function alamat(p) { return String(K.basisData || '.').replace(/\/+$/, '') + '/' + p; }
  function lewatProxy(u) { return K.proxy ? K.proxy + encodeURIComponent(u) : u; }
  function angka(n) { try { return Number(n).toLocaleString('id-ID'); } catch (e) { return String(n); } }

  // XHR dipakai (bukan fetch) supaya juga jalan dari file:// pada aplikasi TV terpaket.
  function ambilJSON(p) {
    return new Promise(function (ok, gagal) {
      var x = new XMLHttpRequest();
      x.open('GET', alamat(p), true);
      x.timeout = 25000;
      x.onload = function () {
        if ((x.status >= 200 && x.status < 300) || (x.status === 0 && x.responseText)) {
          try { ok(JSON.parse(x.responseText)); } catch (e) { gagal(new Error('Format data rusak')); }
        } else { gagal(new Error('Status ' + x.status)); }
      };
      x.onerror = function () { gagal(new Error('Jaringan')); };
      x.ontimeout = function () { gagal(new Error('Waktu habis')); };
      x.send();
    });
  }

  /* ================================================================ Ikon */
  var IKON = {
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    heart: '<path d="M12 20s-7.5-4.6-9.2-9.3A5 5 0 0 1 12 6.6a5 5 0 0 1 9.2 4.1C19.5 15.4 12 20 12 20z"/>',
    heartFull: '<path fill="currentColor" d="M12 20s-7.5-4.6-9.2-9.3A5 5 0 0 1 12 6.6a5 5 0 0 1 9.2 4.1C19.5 15.4 12 20 12 20z"/>',
    history: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5"/><path d="M3.5 3.5v5h5"/><path d="M12 7.5V12l3 2"/>',
    sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    shield: '<path d="M12 3l8 3v6c0 4.8-3.4 8-8 9-4.6-1-8-4.2-8-9V6z"/><path d="M8.8 12.2l2.2 2.2 4.2-4.4"/>',
    play: '<path fill="currentColor" stroke="none" d="M7 4.5v15l12.5-7.5z"/>',
    pause: '<rect fill="currentColor" stroke="none" x="6" y="4.5" width="4" height="15" rx="1"/><rect fill="currentColor" stroke="none" x="14" y="4.5" width="4" height="15" rx="1"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.2"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    prev: '<path fill="currentColor" d="M18 5.5l-9 6.5 9 6.5z"/><path d="M6 5v14"/>',
    next: '<path fill="currentColor" d="M6 5.5l9 6.5-9 6.5z"/><path d="M18 5v14"/>',
    swap: '<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>',
    list: '<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    hd: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M7 9v6M11 9v6M7 12h4M14.5 9v6h1.5a3 3 0 0 0 0-6z"/>',
    alert: '<path d="M12 3.5L22 20.5H2z"/><path d="M12 10v4.5M12 17.5v.2"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.4-5.7L20 8.5"/><path d="M20 3.5v5h-5"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    tv: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M8 2.5l4 3.5 4-3.5"/>',
    wifiOff: '<path d="M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0M12 19h.01"/><path d="M3 3l18 18"/>',
    exit: '<path d="M14 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5"/><path d="M10 8l-4 4 4 4M6 12h10"/>',
    hapus: '<path d="M21 5H8.5L2.5 12l6 7H21z"/><path d="M12 9l6 6M18 9l-6 6"/>',
    spasi: '<path d="M4 10v4h16v-4"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    koran: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/>',
    bola: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5l4 2.9-1.5 4.6h-5L8 10.4z"/>',
    bintang: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3l-5.5 2.9 1-6.2L3 9.6l6.2-.9z"/>',
    musik: '<path d="M9 18V5.5l11-2V16"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7.5 4v16M16.5 4v16M3 9h4.5M3 15h4.5M16.5 9H21M16.5 15H21"/>',
    bulan: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    buku: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5V5.5"/>',
    tas: '<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'
  };
  function ikon(n, kelas) {
    return '<svg class="ikon' + (kelas ? ' ' + kelas : '') + '" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (IKON[n] || IKON.grid) + '</svg>';
  }
  function isiIkonStatis(akar) {
    $$('[data-ikon]', akar).forEach(function (el) { if (!el.firstChild) el.innerHTML = ikon(el.getAttribute('data-ikon')); });
  }

  // Logo Devizcomp — sama dengan web/index.html, huruf miring skewX(-9).
  function logoMerek() {
    return '<svg viewBox="0 0 192 44" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="DEVIZCOMP TV CHANNEL" style="font-family:var(--huruf)">' +
      '<path d="M 31.8 11.9 A 14 14 0 1 0 31.8 32.1" stroke="#FF5B36" stroke-width="8" stroke-linecap="butt"></path>' +
      '<circle cx="28.5" cy="22" r="4.6" fill="#FFFFFF"></circle>' +
      '<g transform="translate(50, 21) skewX(-9)"><text x="0" y="0" fill="#FFFFFF" font-size="19.5" font-weight="800" letter-spacing="0.9">DEVIZCOMP</text></g>' +
      '<g transform="translate(50, 33) skewX(-9)"><text x="0" y="0" fill="#A1A1AA" font-size="7.2" font-weight="600" letter-spacing="3.2">TV CHANNEL</text></g>' +
      '<line x1="50" y1="39" x2="170" y2="39" stroke="#FFFFFF" stroke-width="1.5"></line>' +
      '<line x1="170" y1="39" x2="184" y2="39" stroke="#FF5B36" stroke-width="1.5"></line></svg>';
  }

  /* ================================================================ Teks Indonesia */
  var KATEGORI = {
    animation: 'Animasi', auto: 'Otomotif', business: 'Bisnis', classic: 'Klasik', comedy: 'Komedi',
    cooking: 'Kuliner', culture: 'Budaya', documentary: 'Dokumenter', education: 'Pendidikan',
    entertainment: 'Hiburan', family: 'Keluarga', general: 'Umum', kids: 'Anak-anak',
    legislative: 'Parlemen', lifestyle: 'Gaya hidup', movies: 'Film', music: 'Musik', news: 'Berita',
    outdoor: 'Alam terbuka', public: 'Publik', relax: 'Santai', religious: 'Religi', science: 'Sains',
    series: 'Serial', shop: 'Belanja', sports: 'Olahraga', travel: 'Wisata', weather: 'Cuaca',
    xxx: 'Dewasa', interactive: 'Interaktif', undefined: 'Lainnya'
  };
  var IKON_KATEGORI = {
    news: 'koran', sports: 'bola', kids: 'bintang', animation: 'bintang', family: 'heart', music: 'musik',
    movies: 'film', series: 'film', classic: 'film', religious: 'bulan', education: 'buku', science: 'buku',
    documentary: 'buku', shop: 'tas', general: 'tv', entertainment: 'tv', xxx: 'lock', weather: 'globe', travel: 'globe'
  };
  function namaKat(k) { return KATEGORI[k] || (k ? k.charAt(0).toUpperCase() + k.slice(1) : 'Lainnya'); }
  function labelKategori(ch) {
    var k = ch.kategori || [];
    return k.length ? k.slice(0, 2).map(namaKat).join(' · ') : 'Lainnya';
  }

  var NEGARA_ID = {
    ID: 'Indonesia', US: 'Amerika Serikat', IN: 'India', RU: 'Rusia', DE: 'Jerman', IT: 'Italia', FR: 'Prancis',
    ES: 'Spanyol', GB: 'Inggris Raya', UK: 'Inggris Raya', CN: 'Tiongkok', JP: 'Jepang', KR: 'Korea Selatan',
    KP: 'Korea Utara', MY: 'Malaysia', SG: 'Singapura', TH: 'Thailand', PH: 'Filipina', VN: 'Vietnam',
    SA: 'Arab Saudi', AE: 'Uni Emirat Arab', TR: 'Turki', BR: 'Brasil', MX: 'Meksiko', NL: 'Belanda',
    AU: 'Australia', CA: 'Kanada', EG: 'Mesir', PK: 'Pakistan', BD: 'Bangladesh', CH: 'Swiss', AT: 'Austria',
    PL: 'Polandia', PT: 'Portugal', GR: 'Yunani', AR: 'Argentina', UA: 'Ukraina', IR: 'Iran', IQ: 'Irak',
    BE: 'Belgia', SE: 'Swedia', NO: 'Norwegia', DK: 'Denmark', FI: 'Finlandia', HK: 'Hong Kong',
    TW: 'Taiwan', BN: 'Brunei Darussalam', TL: 'Timor Leste', NZ: 'Selandia Baru', ZA: 'Afrika Selatan',
    CZ: 'Ceko', HU: 'Hongaria', RO: 'Rumania', RS: 'Serbia', HR: 'Kroasia', BG: 'Bulgaria', IL: 'Israel',
    JO: 'Yordania', LB: 'Lebanon', SY: 'Suriah', QA: 'Qatar', KW: 'Kuwait', OM: 'Oman', YE: 'Yaman',
    MA: 'Maroko', DZ: 'Aljazair', TN: 'Tunisia', LY: 'Libya', SD: 'Sudan', NG: 'Nigeria', KE: 'Kenya',
    ET: 'Etiopia', CL: 'Cile', CO: 'Kolombia', PE: 'Peru', VE: 'Venezuela', AF: 'Afganistan', LK: 'Sri Lanka',
    NP: 'Nepal', MM: 'Myanmar', KH: 'Kamboja', LA: 'Laos', MN: 'Mongolia', KZ: 'Kazakstan', IE: 'Irlandia',
    DO: 'Republik Dominika', CU: 'Kuba', BY: 'Belarus', SK: 'Slowakia', SI: 'Slovenia', BA: 'Bosnia dan Herzegovina',
    AL: 'Albania', MK: 'Makedonia Utara', ME: 'Montenegro', XK: 'Kosovo', CY: 'Siprus', IS: 'Islandia', LU: 'Luksemburg'
  };
  var namaRegion = null, namaBahasa = null;
  try { namaRegion = new Intl.DisplayNames(['id'], { type: 'region' }); } catch (e) { namaRegion = null; }
  try { namaBahasa = new Intl.DisplayNames(['id'], { type: 'language' }); } catch (e) { namaBahasa = null; }
  function namaNegara(kode, cadangan) {
    var k = kode === 'UK' ? 'GB' : kode;
    if (NEGARA_ID[kode]) return NEGARA_ID[kode];
    if (namaRegion && k) { try { var n = namaRegion.of(k); if (n && n !== k) return n; } catch (e) { /* lewati */ } }
    return cadangan || kode || '—';
  }
  var BAHASA_ID = { ind: 'Indonesia', eng: 'Inggris', msa: 'Melayu', may: 'Melayu', jav: 'Jawa', sun: 'Sunda', ara: 'Arab', zho: 'Mandarin', chi: 'Mandarin', jpn: 'Jepang', kor: 'Korea', hin: 'Hindi', spa: 'Spanyol', fra: 'Prancis', deu: 'Jerman', rus: 'Rusia', por: 'Portugis', ita: 'Italia', tur: 'Turki', tha: 'Thailand', vie: 'Vietnam' };
  function namaBhs(k) {
    if (BAHASA_ID[k]) return BAHASA_ID[k];
    if (namaBahasa) { try { var n = namaBahasa.of(k); if (n && n !== k) return n.charAt(0).toUpperCase() + n.slice(1); } catch (e) { /* lewati */ } }
    return k;
  }
  function waktuLalu(t) {
    var d = Math.max(0, (Date.now() - t) / 1000);
    if (d < 60) return 'baru saja';
    if (d < 3600) return Math.floor(d / 60) + ' menit lalu';
    if (d < 86400) return Math.floor(d / 3600) + ' jam lalu';
    if (d < 172800) return 'kemarin';
    return Math.floor(d / 86400) + ' hari lalu';
  }

  /* ================================================================ Kualitas */
  function tinggi(q) { var m = /(\d{3,4})/.exec(q || ''); return m ? +m[1] : 0; }
  function kualitasTerbaik(ch) { var h = 0; (ch.sumber || []).forEach(function (s) { h = Math.max(h, tinggi(s.kualitas)); }); return h; }
  function labelTinggi(h) { return h >= 2160 ? '4K' : h >= 1080 ? 'Full HD' : h >= 720 ? 'HD' : h > 0 ? 'SD' : ''; }
  var PILIH_KUALITAS = [
    ['auto', 'Otomatis', 'Menyesuaikan kecepatan internet, bisa sampai Full HD'],
    ['hemat', 'Hemat kuota', 'Paling tinggi 480p'],
    ['hd', 'HD', 'Paling tinggi 720p'],
    ['fhd', 'Full HD', 'Paling tinggi 1080p']
  ];
  var BATAS_KUALITAS = { hemat: 480, hd: 720, fhd: 1080 };
  function labelKualitas(k) { for (var i = 0; i < PILIH_KUALITAS.length; i++) if (PILIH_KUALITAS[i][0] === k) return PILIH_KUALITAS[i][1]; return 'Otomatis'; }

  /* ================================================================ Simpanan */
  var KUNCI_SIMPAN = 'nusatv.smarttv.v1';
  var BAWAAN = {
    negara: 'ID', favorit: [], riwayat: [],
    atur: { kualitas: (K.kualitasAwal === 'auto' || !K.kualitasAwal) ? 'auto' : K.kualitasAwal, pindahOtomatis: true, huruf: 'besar', kontras: false, overlay: 5 },
    ortu: { aktif: false, pin: '', batas: '13', mode: 'kunci', blokir: [], pinSaatBuka: false }
  };
  function salin(o) { return JSON.parse(JSON.stringify(o)); }
  function muatSimpanan() {
    var s = salin(BAWAAN);
    try {
      var d = JSON.parse(localStorage.getItem(KUNCI_SIMPAN) || 'null');
      if (d && typeof d === 'object') {
        Object.keys(d).forEach(function (k) {
          if (s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]) && d[k] && typeof d[k] === 'object') Object.assign(s[k], d[k]);
          else if (d[k] != null) s[k] = d[k];
        });
      }
    } catch (e) { /* pakai bawaan */ }
    return s;
  }
  var S = muatSimpanan();
  function simpan() { try { localStorage.setItem(KUNCI_SIMPAN, JSON.stringify(S)); } catch (e) { /* penyimpanan penuh */ } }
  function ringkas(ch) {
    return { id: ch.id, nama: ch.nama, negara: ch.negara, negaraNama: ch.negaraNama, kategori: ch.kategori || [], bahasa: ch.bahasa || [], nsfw: !!ch.nsfw, logo: ch.logo || null, situs: ch.situs || null, sumber: ch.sumber || [] };
  }

  /* ================================================================ Tema dari database */
  function kecerahan(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 0;
    var n = parseInt(m[1], 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000;
  }
  function maksPx(v, min) { var n = parseFloat(v); return (isFinite(n) ? Math.max(n, min) : min) + 'px'; }
  function pasangTema(t) {
    if (!t || !t.warna) return;
    var a = doc.documentElement;
    function set(n, v) { if (v) a.style.setProperty(n, v); }
    var w = t.warna;
    // Tema WAJIB gelap: warna latar yang terang ditolak.
    if (kecerahan(w.bg) < 60) {
      set('--bg', w.bg); set('--surface', w.surface); set('--elevated', w.elevated);
      set('--primary', w.primary); set('--live', w.live); set('--success', w.success); set('--warning', w.warning);
      set('--outline', w.outline); set('--teks', w.teks); set('--teks2', w.teks2); set('--merek-c', w.merekC);
    }
    var r = t.radius || {};
    set('--r-sm', r.sm); set('--r', r['default']); set('--r-md', r.md); set('--r-lg', r.lg);
    var h = t.huruf || {};
    set('--huruf', h.keluarga);
    set('--body-tv', maksPx(h.tv, 28));
    var st = t.sentuh || {};
    set('--sentuh', maksPx(st.tv, 72));
    var p = (t.platform || {})['smart-tv'] || {};
    set('--kolom-min', p.kolomMin); set('--padding', p.padding);
    set('--fokus-tebal', maksPx(p.fokusTebal, 4));
  }
  function pasangSetelan() {
    var a = doc.documentElement;
    a.setAttribute('data-huruf', S.atur.huruf === 'sangat' ? 'sangat' : 'besar');
    a.setAttribute('data-kontras', S.atur.kontras ? '1' : '0');
  }

  /* ================================================================ Kontrol orang tua */
  var IZIN_SEMUA_UMUR = ['kids', 'animation', 'family', 'education'];
  var BATAS_7 = ['movies', 'series', 'xxx'];
  var LABEL_BATAS = { semua: 'Semua umur', '7': '7+', '13': '13+', '18': '18+' };
  var KET_BATAS = {
    semua: 'Hanya channel anak, keluarga, dan pendidikan.',
    '7': 'Tanpa film, serial, dan konten dewasa.',
    '13': 'Semua channel kecuali konten dewasa.',
    '18': 'Semua channel, termasuk konten dewasa (kecuali kategori yang diblokir).'
  };
  var dibukaSesi = {};   // channel yang sudah dibuka dengan PIN selama aplikasi menyala
  var setujuDewasa = {}; // channel dewasa yang sudah dikonfirmasi saat kunci mati
  function dewasa(ch) { return !!ch.nsfw || (ch.kategori || []).indexOf('xxx') >= 0; }
  function alasanKunci(ch) {
    var o = S.ortu; if (!o.aktif) return '';
    var k = ch.kategori || [];
    if (o.blokir.some(function (b) { return k.indexOf(b) >= 0; })) return 'Kategori ini diblokir';
    if (dewasa(ch) && o.batas !== '18') return 'Konten dewasa (18+)';
    if (o.batas === 'semua' && !k.some(function (x) { return IZIN_SEMUA_UMUR.indexOf(x) >= 0; })) return 'Di luar batas usia Semua umur';
    if (o.batas === '7' && k.some(function (x) { return BATAS_7.indexOf(x) >= 0; })) return 'Di luar batas usia 7+';
    return '';
  }
  function terkunci(ch) { return !!alasanKunci(ch) && !dibukaSesi[ch.id]; }
  function terlihat(ch) { return !(S.ortu.aktif && S.ortu.mode === 'sembunyi' && alasanKunci(ch)); }
  function denganPin(alasan, lanjut) {
    if (S.ortu.aktif && S.ortu.pin) bukaPin({ mode: 'cek', judul: 'Masukkan PIN orang tua', sub: alasan, lalu: lanjut });
    else lanjut();
  }
  function perbaruiTandaOrtu() { $('#tandaOrtu').hidden = !S.ortu.aktif; }

  /* ================================================================ Data */
  var indeks = null;               // isi index.json
  var dataNegara = { kode: null, nama: '', channel: [], status: 'kosong' };
  var petaChannel = {};
  var daftarKonteks = {};          // konteks kartu → daftar channel (untuk ganti channel di pemutar)

  function entriNegara(kode) {
    var n = (indeks && indeks.negara) || [];
    for (var i = 0; i < n.length; i++) if (n[i].negara === kode) return n[i];
    return null;
  }
  function muatNegara(kode) {
    var e = entriNegara(kode) || entriNegara('ID') || ((indeks && indeks.negara) || [])[0];
    if (!e) { dataNegara = { kode: kode, nama: kode, channel: [], status: 'galat' }; return Promise.resolve(); }
    dataNegara = { kode: e.negara, nama: namaNegara(e.negara, e.nama), channel: [], status: 'muat' };
    $('#namaNegaraAtas').textContent = dataNegara.nama;
    var kodeMuat = e.negara;
    return ambilJSON('data/channels/' + (e.file || ('by-country/' + e.negara + '.json'))).then(function (d) {
      if (dataNegara.kode !== kodeMuat) return;
      var list = (d && (d.channel || d.channels)) || [];
      list.forEach(function (c) { petaChannel[c.id] = c; });
      dataNegara.channel = list;
      dataNegara.status = 'siap';
      segarkanBilaPerlu();
    }, function () {
      if (dataNegara.kode !== kodeMuat) return;
      dataNegara.status = 'galat';
      segarkanBilaPerlu();
    });
  }
  function channelTerlihat() { return dataNegara.channel.filter(terlihat); }
  function cariChannel(id) {
    if (petaChannel[id]) return petaChannel[id];
    var semua = S.favorit.concat(S.riwayat.map(function (r) { return r.ch; }));
    for (var i = 0; i < semua.length; i++) if (semua[i] && semua[i].id === id) return semua[i];
    return null;
  }
  function favorit(id) { return S.favorit.some(function (c) { return c.id === id; }); }
  function aturFavorit(ch) {
    if (favorit(ch.id)) { S.favorit = S.favorit.filter(function (c) { return c.id !== ch.id; }); simpan(); toast('Dihapus dari Daftar Saya'); return false; }
    S.favorit.unshift(ringkas(ch)); simpan(); toast('Ditambahkan ke Daftar Saya'); return true;
  }
  function catatRiwayat(ch) {
    S.riwayat = S.riwayat.filter(function (r) { return r.ch && r.ch.id !== ch.id; });
    S.riwayat.unshift({ ch: ringkas(ch), waktu: Date.now() });
    if (S.riwayat.length > 30) S.riwayat.length = 30;
    simpan();
  }

  /* ================================================================ Potongan tampilan */
  function inisial(nama) {
    var k = String(nama || '?').replace(/[^\w\s]/g, ' ').trim().split(/\s+/);
    return ((k[0] || '?').charAt(0) + (k[1] ? k[1].charAt(0) : (k[0] || '').charAt(1) || '')).toUpperCase();
  }
  function logoHtml(ch) {
    var cad = '<span class="logo-cadangan">' + esc(inisial(ch.nama)) + '</span>';
    if (!ch.logo) return cad;
    return '<img src="' + esc(ch.logo) + '" alt="" loading="lazy" referrerpolicy="no-referrer" data-inisial="' + esc(inisial(ch.nama)) + '">';
  }
  function kartuChannel(ch, i, konteks) {
    var k = labelTinggi(kualitasTerbaik(ch));
    var kunci = terkunci(ch);
    return '<button type="button" class="kartu" data-f data-k="' + esc(konteks + ':' + ch.id) + '" data-aksi="putar" data-id="' + esc(ch.id) + '" data-konteks="' + esc(konteks) + '" data-i="' + i + '" aria-label="' + esc(ch.nama + (dewasa(ch) ? ', konten dewasa 18+' : '') + (kunci ? ', terkunci' : '')) + '">' +
      '<span class="kartu-gambar">' + logoHtml(ch) +
      (k ? '<span class="lencana lencana-kualitas kartu-lencana-kiri">' + k + '</span>' : '') +
      (dewasa(ch) ? '<span class="lencana lencana-dewasa kartu-lencana-kanan">18+</span>' : '') +
      (kunci ? '<span class="kunci-tutup">' + ikon('lock') + '<span>Terkunci</span></span>' : '') +
      '</span><span class="kartu-teks"><span class="kartu-nama">' + esc(ch.nama) + '</span><span class="kartu-meta">' + esc(labelKategori(ch)) + '</span></span></button>';
  }
  function kisiChannel(list, konteks, id) {
    daftarKonteks[konteks] = list;
    return '<div class="kisi" id="' + (id || 'kisiUtama') + '" data-konteks="' + esc(konteks) + '" data-total="' + list.length + '" data-tampil="0"></div>';
  }
  var BATCH = 40;
  function isiKisi(kisi, sampai) {
    if (!kisi) return;
    var konteks = kisi.getAttribute('data-konteks');
    var list = daftarKonteks[konteks] || [];
    var tampil = +kisi.getAttribute('data-tampil');
    var akhir = Math.min(list.length, Math.max(sampai || 0, tampil + BATCH));
    if (akhir <= tampil) return;
    var html = '';
    for (var i = tampil; i < akhir; i++) html += kartuChannel(list[i], i, konteks);
    kisi.insertAdjacentHTML('beforeend', html);
    kisi.setAttribute('data-tampil', akhir);
  }
  function periksaMuatLagi(el) {
    if (!el || el.getAttribute('data-i') == null) return;
    var kisi = el.parentElement;
    if (!kisi || !kisi.classList.contains('kisi')) return;
    var tampil = +kisi.getAttribute('data-tampil'), total = +kisi.getAttribute('data-total');
    if (tampil < total && +el.getAttribute('data-i') >= tampil - 12) isiKisi(kisi);
  }
  function rak(judul, list, konteks, lihatSemua) {
    if (!list.length) return '';
    daftarKonteks[konteks] = list;
    var maks = list.slice(0, 18);
    var html = '<section class="rak"><h2 class="judul-bagian">' + esc(judul) + ' <span class="jumlah">' + angka(list.length) + ' channel</span></h2><div class="rak-gulir" data-gulir="x">';
    maks.forEach(function (c, i) { html += kartuChannel(c, i, konteks); });
    if (lihatSemua && list.length > maks.length) {
      html += '<button type="button" class="kartu kartu-semua" data-f data-k="semua:' + esc(konteks) + '" data-aksi="ke" data-layar="daftar" data-kat="' + esc(lihatSemua) + '">' + ikon('grid') + '<span>Lihat semua<small>' + angka(list.length) + ' channel</small></span></button>';
    }
    return html + '</div></section>';
  }
  function kosong(ik, judul, teks, tombol) {
    return '<div class="kosong-blok"><div class="ikon-dialog' + (ik === 'alert' || ik === 'wifiOff' ? ' merah' : '') + '">' + ikon(ik) + '</div><h2>' + esc(judul) + '</h2><p>' + esc(teks) + '</p>' + (tombol || '') + '</div>';
  }
  function tombolHtml(label, aksi, atribut, ik, utama, kunci) {
    return '<button type="button" class="tombol' + (utama ? ' tombol-utama' : '') + '" data-f data-k="' + esc(kunci || ('t:' + aksi)) + '" data-aksi="' + aksi + '" ' + (atribut || '') + '>' + (ik ? ikon(ik) : '') + '<span>' + esc(label) + '</span></button>';
  }
  function keadaanData() {
    if (dataNegara.status === 'muat' || dataNegara.status === 'kosong') return '<div class="memuat"><span class="putaran"></span>Memuat channel ' + esc(dataNegara.nama || '') + '…</div>';
    if (dataNegara.status === 'galat') return kosong('wifiOff', 'Channel tidak dapat dimuat', 'Daftar channel ' + (dataNegara.nama || '') + ' gagal diambil. Periksa sambungan internet, lalu coba lagi.', '<div class="baris-tombol">' + tombolHtml('Coba lagi', 'muatUlang', '', 'refresh', true) + tombolHtml('Pilih negara lain', 'ke', 'data-layar="negara"', 'globe') + '</div>');
    return '';
  }
  function baris(o) {
    // o: {k, aksi, attr, ikon, logo(ch), judul, ket, nilai, mati, saklar}
    return '<button type="button" class="baris" data-f data-k="' + esc(o.k) + '" data-aksi="' + o.aksi + '" ' + (o.attr || '') + '>' +
      (o.logo ? '<span class="baris-logo">' + logoHtml(o.logo) + '</span>' : (o.ikon ? '<span class="baris-ikon">' + ikon(o.ikon) + '</span>' : '')) +
      '<span class="baris-teks"><span class="baris-judul">' + esc(o.judul) + '</span>' + (o.ket ? '<span class="baris-ket">' + esc(o.ket) + '</span>' : '') + '</span>' +
      (o.saklar != null ? '<span class="baris-nilai' + (o.saklar ? '' : ' mati') + '">' + (o.saklar ? 'Aktif' : 'Mati') + '<span class="saklar' + (o.saklar ? ' nyala' : '') + '"></span></span>' : '') +
      (o.nilai ? '<span class="baris-nilai' + (o.mati ? ' mati' : '') + '">' + o.nilai + '</span>' : '') +
      '</button>';
  }

  /* ================================================================ Layar */
  var LAYAR = {};

  // tv_02 · Beranda
  LAYAR.beranda = {
    judul: function () { return 'Beranda'; },
    kecil: function () { return 'Siaran langsung · ' + (dataNegara.nama || ''); },
    html: function () {
      var html = '';
      var riw = S.riwayat.map(function (r) { return r.ch; }).filter(function (c) { return c && terlihat(c); });
      if (dataNegara.status !== 'siap') {
        return keadaanData() + rak('Lanjutkan menonton', riw, 'riw');
      }
      var list = channelTerlihat();
      if (!list.length) return kosong('tv', 'Belum ada channel', 'Tidak ada channel yang bisa ditampilkan untuk ' + dataNegara.nama + ' dengan pengaturan orang tua saat ini.', tombolHtml('Pilih negara lain', 'ke', 'data-layar="negara"', 'globe', true));
      var h = pilihSorotan(list);
      if (h) {
        daftarKonteks.hero = list; petaChannel[h.id] = h;
        var q = labelTinggi(kualitasTerbaik(h));
        html += '<section class="hero"><div class="hero-latar">' + logoHtml(h) + '</div><div class="hero-isi">' +
          '<div class="lencana-baris"><span class="lencana-langsung"><i></i>LANGSUNG</span>' + (q ? '<span class="lencana lencana-kualitas">' + q + '</span>' : '') + (dewasa(h) ? '<span class="lencana lencana-dewasa">18+</span>' : '') + '</div>' +
          '<p class="hero-sub">Pilihan hari ini · ' + esc(dataNegara.nama) + '</p>' +
          '<h2 class="hero-judul">' + esc(h.nama) + '</h2>' +
          '<p class="hero-meta">' + esc(labelKategori(h)) + ' · ' + (h.sumber || []).length + ' sumber siaran</p>' +
          '<div class="hero-tombol">' +
          '<button type="button" class="tombol tombol-utama" data-f data-k="hero:tonton" data-aksi="putar" data-id="' + esc(h.id) + '" data-konteks="hero" data-i="' + list.indexOf(h) + '">' + ikon('play') + '<span>Tonton sekarang</span></button>' +
          '<button type="button" class="tombol" data-f data-k="hero:favorit" data-aksi="favorit" data-id="' + esc(h.id) + '">' + ikon(favorit(h.id) ? 'check' : 'plus') + '<span>' + (favorit(h.id) ? 'Ada di Daftar Saya' : 'Daftar Saya') + '</span></button>' +
          '<button type="button" class="tombol" data-f data-k="hero:info" data-aksi="detail" data-id="' + esc(h.id) + '">' + ikon('info') + '<span>Info channel</span></button>' +
          '</div></div></section>';
      }
      html += rak('Lanjutkan menonton', riw, 'riw');
      html += rak('Daftar Saya', S.favorit.filter(terlihat), 'fav');
      html += rak('Kualitas Full HD', list.filter(function (c) { return kualitasTerbaik(c) >= 1080; }), 'fhd');
      hitungKategori(list).slice(0, 6).forEach(function (k) {
        html += rak(namaKat(k.kunci), list.filter(function (c) { return (c.kategori || []).indexOf(k.kunci) >= 0 || (k.kunci === 'undefined' && !(c.kategori || []).length); }), 'kat-' + k.kunci, k.kunci);
      });
      html += rak('Semua channel ' + dataNegara.nama, list, 'semua', '*');
      return html;
    }
  };
  function pilihSorotan(list) {
    var calon = list.filter(function (c) { return !dewasa(c) && !terkunci(c) && kualitasTerbaik(c) >= 720 && c.logo; });
    if (!calon.length) calon = list.filter(function (c) { return !dewasa(c) && !terkunci(c); });
    if (!calon.length) return null;
    var hari = Math.floor(Date.now() / 86400000);
    return calon[hari % calon.length];
  }
  function hitungKategori(list) {
    var hit = {};
    list.forEach(function (c) {
      var k = (c.kategori && c.kategori.length) ? c.kategori : ['undefined'];
      k.forEach(function (x) { hit[x] = (hit[x] || 0) + 1; });
    });
    return Object.keys(hit).map(function (k) { return { kunci: k, jumlah: hit[k] }; }).sort(function (a, b) { return b.jumlah - a.jumlah; });
  }

  // tv_03 · Pilih negara
  LAYAR.negara = {
    judul: function () { return 'Pilih negara'; },
    kecil: function () { return indeks ? angka(indeks.totalNegara || indeks.negara.length) + ' negara · ' + angka(indeks.totalChannel || 0) + ' channel' : 'Negara'; },
    html: function () {
      var n = (indeks && indeks.negara) || [];
      var html = '<p class="sub">Pilih negara untuk melihat daftar channel-nya. Negara yang sedang dipakai ditandai merah.</p><div class="kisi-ubin">';
      n.forEach(function (e) {
        var aktif = e.negara === dataNegara.kode;
        html += '<button type="button" class="ubin' + (aktif ? ' aktif' : '') + '" data-f data-k="neg:' + esc(e.negara) + '" data-aksi="negara" data-kode="' + esc(e.negara) + '">' +
          '<span class="ubin-kode">' + esc(e.negara) + '</span><span class="ubin-teks"><span class="ubin-nama">' + esc(namaNegara(e.negara, e.nama)) + '</span><span class="ubin-jumlah">' + angka(e.jumlah) + ' channel</span></span>' +
          (aktif ? '<span class="ubin-cek">' + ikon('check') + '</span>' : '') + '</button>';
      });
      return html + '</div>';
    },
    fokusAwal: '.ubin.aktif'
  };

  // tv_04 · Kategori
  LAYAR.kategori = {
    judul: function () { return 'Kategori'; },
    kecil: function () { return 'Channel ' + (dataNegara.nama || ''); },
    html: function () {
      if (dataNegara.status !== 'siap') return keadaanData();
      var list = channelTerlihat();
      var html = '<p class="sub">Pilih jenis acara yang ingin ditonton.</p><div class="kisi-ubin">';
      html += '<button type="button" class="ubin" data-f data-k="kat:*" data-aksi="ke" data-layar="daftar" data-kat="*"><span class="ubin-kode">' + ikon('grid') + '</span><span class="ubin-teks"><span class="ubin-nama">Semua channel</span><span class="ubin-jumlah">' + angka(list.length) + ' channel</span></span></button>';
      hitungKategori(list).forEach(function (k) {
        html += '<button type="button" class="ubin" data-f data-k="kat:' + esc(k.kunci) + '" data-aksi="ke" data-layar="daftar" data-kat="' + esc(k.kunci) + '"><span class="ubin-kode">' + ikon(IKON_KATEGORI[k.kunci] || 'tv') + '</span><span class="ubin-teks"><span class="ubin-nama">' + esc(namaKat(k.kunci)) + '</span><span class="ubin-jumlah">' + angka(k.jumlah) + ' channel</span></span>' + (k.kunci === 'xxx' ? '<span class="lencana lencana-dewasa ubin-cek">18+</span>' : '') + '</button>';
      });
      return html + '</div>';
    }
  };

  // tv_06 · Daftar channel (per kategori)
  function saringKat(list, kat) {
    if (!kat || kat === '*') return list;
    return list.filter(function (c) { return kat === 'undefined' ? !(c.kategori || []).length : (c.kategori || []).indexOf(kat) >= 0; });
  }
  LAYAR.daftar = {
    judul: function (p) { return (!p.kat || p.kat === '*') ? 'Semua channel' : namaKat(p.kat); },
    kecil: function () { return 'Channel ' + (dataNegara.nama || ''); },
    html: function (p) {
      if (dataNegara.status !== 'siap') return keadaanData();
      var semua = channelTerlihat();
      var list = saringKat(semua, p.kat);
      var html = '<div class="chip-baris" data-gulir="x">';
      html += '<button type="button" class="chip' + ((!p.kat || p.kat === '*') ? ' aktif' : '') + '" data-f data-k="chip:*" data-aksi="chip" data-kat="*">Semua <small>' + angka(semua.length) + '</small></button>';
      hitungKategori(semua).forEach(function (k) {
        html += '<button type="button" class="chip' + (p.kat === k.kunci ? ' aktif' : '') + '" data-f data-k="chip:' + esc(k.kunci) + '" data-aksi="chip" data-kat="' + esc(k.kunci) + '">' + esc(namaKat(k.kunci)) + ' <small>' + angka(k.jumlah) + '</small></button>';
      });
      html += '</div><h2 class="judul-bagian">' + esc(LAYAR.daftar.judul(p)) + ' <span class="jumlah">' + angka(list.length) + ' channel</span></h2>';
      if (!list.length) return html + kosong('tv', 'Tidak ada channel', 'Belum ada channel di kategori ini.');
      return html + kisiChannel(list, 'daftar');
    },
    fokusAwal: '#kisiUtama .kartu'
  };

  // tv_07 · Detail channel
  LAYAR.detail = {
    judul: function () { return 'Info channel'; },
    kecil: function (p) { var c = cariChannel(p.id); return c ? namaNegara(c.negara, c.negaraNama) : ''; },
    html: function (p) {
      var c = cariChannel(p.id);
      if (!c) return kosong('alert', 'Channel tidak ditemukan', 'Data channel ini tidak tersedia lagi.');
      var q = kualitasTerbaik(c), alasan = alasanKunci(c), kunci = terkunci(c);
      var bhs = (c.bahasa || []).map(namaBhs).join(', ') || 'Tidak diketahui';
      var html = '<div class="detail"><div class="detail-logo">' + logoHtml(c) + (dewasa(c) ? '<span class="lencana lencana-dewasa kartu-lencana-kanan">18+</span>' : '') + '</div><div class="detail-info">' +
        '<div class="lencana-baris"><span class="lencana-langsung"><i></i>LANGSUNG</span>' + (q ? '<span class="lencana lencana-kualitas">' + labelTinggi(q) + ' · ' + q + 'p</span>' : '') + (dewasa(c) ? '<span class="lencana lencana-dewasa">18+ Konten dewasa</span>' : '') + '</div>' +
        '<h2>' + esc(c.nama) + '</h2>' +
        (alasan ? '<div class="pemberitahuan">' + ikon('lock') + '<span>' + esc(alasan) + (kunci ? '. Perlu PIN orang tua untuk menonton.' : '. Sudah dibuka dengan PIN.') + '</span></div>' : '') +
        '<dl class="data"><dt>Negara</dt><dd>' + esc(namaNegara(c.negara, c.negaraNama)) + '</dd>' +
        '<dt>Kategori</dt><dd>' + esc((c.kategori || []).map(namaKat).join(', ') || 'Lainnya') + '</dd>' +
        '<dt>Bahasa</dt><dd>' + esc(bhs) + '</dd>' +
        '<dt>Situs web</dt><dd>' + esc(c.situs ? String(c.situs).replace(/^https?:\/\//, '').replace(/\/$/, '') : 'Tidak ada') + '</dd>' +
        '<dt>Sumber siaran</dt><dd>' + (c.sumber || []).length + ' sumber</dd></dl>' +
        '<div class="baris-tombol">' +
        '<button type="button" class="tombol tombol-utama" data-f data-k="det:tonton" data-aksi="putar" data-id="' + esc(c.id) + '" data-konteks="detail" data-i="0">' + ikon(kunci ? 'lock' : 'play') + '<span>Tonton sekarang</span></button>' +
        '<button type="button" class="tombol" data-f data-k="det:favorit" data-aksi="favorit" data-id="' + esc(c.id) + '">' + ikon(favorit(c.id) ? 'heartFull' : 'heart') + '<span>' + (favorit(c.id) ? 'Hapus dari Daftar Saya' : 'Tambah ke Daftar Saya') + '</span></button>' +
        '</div></div></div>';
      daftarKonteks.detail = [c];
      html += '<h2 class="judul-bagian">Pilih sumber siaran <span class="jumlah">Kalau satu sumber gagal, aplikasi pindah otomatis ke sumber berikutnya</span></h2><div class="daftar-sumber">';
      (c.sumber || []).forEach(function (s, i) {
        var t = tinggi(s.kualitas);
        html += baris({ k: 'sum:' + i, aksi: 'sumber', attr: 'data-id="' + esc(c.id) + '" data-s="' + i + '"', ikon: 'play', judul: 'Sumber ' + (i + 1), ket: t ? labelTinggi(t) + ' · ' + t + 'p' : 'Kualitas menyesuaikan', nilai: 'Putar' });
      });
      return html + '</div>';
    },
    fokusAwal: '[data-k="det:tonton"]'
  };

  // tv_11 · Cari
  var KEYS = 'abcdefghijklmnopqrstuvwxyz0123456789'.split('');
  LAYAR.cari = {
    judul: function () { return 'Cari channel'; },
    kecil: function () { return 'Di ' + (dataNegara.nama || '') + ' dan Daftar Saya'; },
    html: function (p) {
      var q = p.q || '';
      var html = '<div class="cari"><div class="cari-panel" data-lompat><div class="cari-kotak" id="cariKotak">' + ikon('search') + teksCari(q) + '</div><div class="papan-ketik">';
      KEYS.forEach(function (c) { html += '<button type="button" class="tuts" data-f data-k="kb:' + c + '" data-aksi="kb" data-c="' + c + '">' + c.toUpperCase() + '</button>'; });
      html += '<button type="button" class="tuts lebar" data-f data-k="kb:spasi" data-aksi="kb" data-c=" ">' + ikon('spasi') + 'Spasi</button>' +
        '<button type="button" class="tuts lebar" data-f data-k="kb:hapus" data-aksi="kb" data-c="hapus">' + ikon('hapus') + 'Hapus</button>' +
        '<button type="button" class="tuts lebar" data-f data-k="kb:bersih" data-aksi="kb" data-c="bersih">' + ikon('x') + 'Bersihkan</button>';
      html += '</div></div><div id="hasilCari">' + hasilCari(q) + '</div></div>';
      return html;
    },
    fokusAwal: '[data-k="kb:a"]'
  };
  function teksCari(q) { return q ? '<span>' + esc(q) + '</span><span class="kursor"></span>' : '<span class="kosong">Ketik nama channel…</span><span class="kursor"></span>'; }
  function hasilCari(q) {
    if (dataNegara.status !== 'siap') return keadaanData();
    var sumber = channelTerlihat();
    var ada = {}; sumber.forEach(function (c) { ada[c.id] = 1; });
    S.favorit.forEach(function (c) { if (!ada[c.id] && terlihat(c)) { sumber.push(c); ada[c.id] = 1; } });
    var t = q.trim().toLowerCase();
    var list = t ? sumber.filter(function (c) {
      return String(c.nama).toLowerCase().indexOf(t) >= 0 || (c.kategori || []).some(function (k) { return namaKat(k).toLowerCase().indexOf(t) >= 0; });
    }) : sumber.slice(0, 24);
    var judul = t ? 'Hasil untuk “' + q.trim() + '”' : 'Saran channel';
    var html = '<h2 class="judul-bagian" style="margin-top:0">' + esc(judul) + ' <span class="jumlah">' + angka(list.length) + ' channel</span></h2>';
    if (!list.length) return html + kosong('search', 'Tidak ada yang cocok', 'Coba kata lain, misalnya nama stasiun atau “berita”.');
    return html + kisiChannel(list, 'cari', 'kisiCari');
  }

  // tv_12 · Daftar Saya
  LAYAR.saya = {
    judul: function () { return 'Daftar Saya'; },
    kecil: function () { return angka(S.favorit.length) + ' channel favorit'; },
    html: function () {
      var list = S.favorit.filter(terlihat);
      list.forEach(function (c) { if (!petaChannel[c.id]) petaChannel[c.id] = c; });
      if (!list.length) return kosong('heart', 'Daftar Saya masih kosong', 'Saat menonton, pilih tombol “Daftar Saya” untuk menyimpan channel favorit di sini.', tombolHtml('Jelajahi channel', 'ke', 'data-layar="beranda"', 'home', true));
      return '<p class="sub">Channel favorit Anda dari semua negara. Tersimpan di TV ini.</p>' + kisiChannel(list, 'saya');
    },
    fokusAwal: '#kisiUtama .kartu'
  };

  // tv_13 · Riwayat
  LAYAR.riwayat = {
    judul: function () { return 'Riwayat tontonan'; },
    kecil: function () { return angka(S.riwayat.length) + ' channel terakhir'; },
    html: function () {
      var r = S.riwayat.filter(function (x) { return x.ch && terlihat(x.ch); });
      if (!r.length) return kosong('history', 'Belum ada riwayat', 'Channel yang Anda tonton akan muncul di sini supaya mudah dibuka lagi.', tombolHtml('Mulai menonton', 'ke', 'data-layar="beranda"', 'play', true));
      daftarKonteks.riwayat = r.map(function (x) { return x.ch; });
      var html = '<div class="baris-tombol" style="margin-bottom:24px">' + tombolHtml('Hapus semua riwayat', 'hapusRiwayat', '', 'x') + '</div><div class="tumpuk">';
      r.forEach(function (x, i) {
        if (!petaChannel[x.ch.id]) petaChannel[x.ch.id] = x.ch;
        html += baris({ k: 'riwayat:' + x.ch.id, aksi: 'putar', attr: 'data-id="' + esc(x.ch.id) + '" data-konteks="riwayat" data-i="' + i + '"', logo: x.ch, judul: x.ch.nama + (dewasa(x.ch) ? '  · 18+' : ''), ket: namaNegara(x.ch.negara, x.ch.negaraNama) + ' · ' + labelKategori(x.ch) + ' · ' + waktuLalu(x.waktu), nilai: ikon(terkunci(x.ch) ? 'lock' : 'play') + (terkunci(x.ch) ? 'Terkunci' : 'Tonton') });
      });
      return html + '</div>';
    },
    fokusAwal: '.tumpuk .baris'
  };

  // tv_14 · Pengaturan
  LAYAR.pengaturan = {
    judul: function () { return 'Pengaturan'; },
    kecil: function () { return 'Tampilan dan pemutar'; },
    html: function () {
      var a = S.atur;
      var html = '<div class="tumpuk">';
      html += '<h2 class="judul-bagian">Pemutar</h2>';
      html += baris({ k: 'atur:kualitas', aksi: 'aturKualitas', ikon: 'hd', judul: 'Kualitas gambar', ket: 'Otomatis menghemat kuota dan tetap bisa Full HD bila internet kencang', nilai: esc(labelKualitas(a.kualitas)) + ' ›' });
      html += baris({ k: 'atur:pindah', aksi: 'aturPindah', ikon: 'swap', judul: 'Pindah sumber otomatis', ket: 'Bila satu sumber siaran gagal, langsung coba sumber berikutnya', saklar: !!a.pindahOtomatis });
      html += baris({ k: 'atur:overlay', aksi: 'aturOverlay', ikon: 'info', judul: 'Sembunyikan kontrol pemutar', ket: 'Kontrol di layar menghilang sendiri setelah beberapa detik', nilai: a.overlay + ' detik ›' });
      html += '<h2 class="judul-bagian">Tampilan</h2>';
      html += baris({ k: 'atur:huruf', aksi: 'aturHuruf', ikon: 'sliders', judul: 'Ukuran huruf', ket: 'Huruf lebih besar lebih nyaman dibaca dari jauh', nilai: (a.huruf === 'sangat' ? 'Sangat besar' : 'Besar') + ' ›' });
      html += baris({ k: 'atur:kontras', aksi: 'aturKontras', ikon: 'sliders', judul: 'Kontras tinggi', ket: 'Teks keterangan dan garis tepi dibuat lebih terang', saklar: !!a.kontras });
      html += '<h2 class="judul-bagian">Channel</h2>';
      html += baris({ k: 'atur:negara', aksi: 'ke', attr: 'data-layar="negara"', ikon: 'globe', judul: 'Negara', ket: 'Daftar channel yang tampil di Beranda', nilai: esc(dataNegara.nama || '') + ' ›' });
      html += baris({ k: 'atur:ortu', aksi: 'ke', attr: 'data-layar="orangtua"', ikon: 'shield', judul: 'Kontrol orang tua', ket: 'PIN, batas usia, dan penanda channel dewasa', nilai: (S.ortu.aktif ? 'Aktif' : 'Mati') + ' ›', mati: !S.ortu.aktif });
      html += '<h2 class="judul-bagian">Tentang</h2>';
      html += '<div class="kotak"><p><b>NUSA TV untuk Smart TV</b> · versi 1.0</p><p class="sub" style="margin-top:10px">Daftar channel publik (free-to-air) dari iptv-org: ' +
        angka((indeks && indeks.totalChannel) || 0) + ' channel di ' + angka((indeks && indeks.totalNegara) || 0) + ' negara.' +
        (indeks && indeks.diperbarui ? ' Diperbarui ' + esc(new Date(indeks.diperbarui).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })) + '.' : '') +
        ' Daftar Saya, riwayat, dan PIN hanya tersimpan di TV ini.</p></div>';
      return html + '</div>';
    }
  };

  // tv_05 · Kontrol orang tua + penanda channel dewasa
  LAYAR.orangtua = {
    judul: function () { return 'Kontrol orang tua'; },
    kecil: function () { return 'Keamanan keluarga'; },
    html: function () {
      var o = S.ortu;
      var jumlahDewasa = dataNegara.channel.filter(dewasa).length;
      var jumlahKunci = dataNegara.channel.filter(function (c) { return !!alasanKunci(c); }).length;
      var html = '<div class="ortu"><div class="tumpuk">';
      html += '<div class="ortu-status' + (o.aktif ? '' : ' mati') + '"><span class="baris-ikon">' + ikon(o.aktif ? 'shield' : 'alert') + '</span><span class="baris-teks"><span class="baris-judul">' +
        (o.aktif ? 'Kunci orang tua sedang aktif' : 'Kunci orang tua sedang mati') + '</span><span class="baris-ket">' +
        (o.aktif ? angka(jumlahKunci) + ' channel di ' + esc(dataNegara.nama) + (o.mode === 'sembunyi' ? ' disembunyikan.' : ' perlu PIN untuk ditonton.') : 'Semua channel tampil. Channel dewasa tetap diberi tanda 18+ dan meminta konfirmasi.') + '</span></span></div>';
      html += baris({ k: 'ortu:aktif', aksi: 'ortuAktif', ikon: 'lock', judul: 'Kunci orang tua', ket: o.pin ? 'Mengubah pengaturan ini perlu PIN' : 'Anda akan diminta membuat PIN 4 angka', saklar: !!o.aktif });
      html += baris({ k: 'ortu:pin', aksi: 'ortuPin', ikon: 'shield', judul: 'PIN 4 angka', ket: o.pin ? 'Sudah diatur  • • • •' : 'Belum diatur', nilai: (o.pin ? 'Ubah PIN' : 'Buat PIN') + ' ›' });
      html += baris({ k: 'ortu:buka', aksi: 'ortuBuka', ikon: 'tv', judul: 'Minta PIN saat aplikasi dibuka', ket: 'Cocok bila TV sering dipakai anak sendirian', saklar: !!o.pinSaatBuka });
      html += '<h2 class="judul-bagian">Batas usia</h2><p class="sub">' + esc(KET_BATAS[o.batas] || '') + '</p><div class="segmen">';
      ['semua', '7', '13', '18'].forEach(function (b) {
        html += '<button type="button" class="chip' + (o.batas === b ? ' aktif' : '') + '" data-f data-k="batas:' + b + '" data-aksi="ortuBatas" data-v="' + b + '">' + LABEL_BATAS[b] + '</button>';
      });
      html += '</div><h2 class="judul-bagian">Channel yang terkunci</h2><div class="segmen">' +
        '<button type="button" class="chip' + (o.mode === 'kunci' ? ' aktif' : '') + '" data-f data-k="mode:kunci" data-aksi="ortuMode" data-v="kunci">' + ikon('lock') + 'Tampilkan, minta PIN</button>' +
        '<button type="button" class="chip' + (o.mode === 'sembunyi' ? ' aktif' : '') + '" data-f data-k="mode:sembunyi" data-aksi="ortuMode" data-v="sembunyi">' + ikon('x') + 'Sembunyikan</button></div>';
      html += '<h2 class="judul-bagian">Blokir kategori</h2><p class="sub">Kategori yang dipilih selalu terkunci, berapa pun batas usianya.</p><div class="segmen">';
      var kat = hitungKategori(dataNegara.channel).map(function (k) { return k.kunci; });
      o.blokir.forEach(function (b) { if (kat.indexOf(b) < 0) kat.push(b); });
      ['xxx', 'movies', 'series', 'news'].forEach(function (b) { if (kat.indexOf(b) < 0) kat.push(b); });
      kat.forEach(function (k) {
        var on = o.blokir.indexOf(k) >= 0;
        html += '<button type="button" class="chip' + (on ? ' aktif' : '') + '" data-f data-k="blok:' + esc(k) + '" data-aksi="ortuBlokir" data-v="' + esc(k) + '">' + (on ? ikon('lock') : '') + esc(namaKat(k)) + '</button>';
      });
      html += '</div></div>';
      // Penanda channel dewasa (contoh)
      html += '<aside class="kotak"><h3>Penanda channel dewasa</h3>' +
        '<div class="kartu contoh-kartu" aria-hidden="true"><span class="kartu-gambar"><span class="lencana lencana-dewasa kartu-lencana-kanan">18+</span><span class="kunci-tutup">' + ikon('lock') + '<span>Terkunci</span></span></span><span class="kartu-teks"><span class="kartu-nama">Contoh channel dewasa</span><span class="kartu-meta">Dewasa · Film</span></span></div>' +
        '<div class="legenda"><div><span class="lencana lencana-dewasa">18+</span><p><b>Konten dewasa</b>Tanda merah di pojok kanan atas setiap kartu, di Info channel, dan di pemutar.</p></div>' +
        '<div><span class="lambang-kunci">' + ikon('lock') + '</span><p><b>Terkunci</b>Channel di luar batas usia atau kategori yang diblokir. Perlu PIN untuk menonton.</p></div>' +
        '<div><span class="lambang-kunci">' + ikon('info') + '</span><p><b>' + angka(jumlahDewasa) + ' channel dewasa</b>ditemukan di daftar ' + esc(dataNegara.nama || '') + '.</p></div></div>' +
        '<p class="sub" style="margin-top:22px;font-size:.82em">Lupa PIN? PIN hanya tersimpan di TV ini. Hapus data aplikasi NUSA TV lewat pengaturan TV, lalu buat PIN baru.</p></aside></div>';
      return html;
    },
    fokusAwal: '[data-k="ortu:aktif"]'
  };

  /* ================================================================ Riwayat layar */
  var tumpukan = [];
  var layarEl, isiEl;
  function layarSekarang() { return tumpukan[tumpukan.length - 1]; }
  function ke(nama, param, opsi) {
    opsi = opsi || {};
    var cur = layarSekarang();
    if (cur) { cur.fokus = kunciFokus(); cur.gulir = isiEl.scrollTop; }
    if (opsi.akar) tumpukan = [];
    if (opsi.ganti) tumpukan.pop();
    tumpukan.push({ nama: nama, param: param || {}, fokus: null });
    render(false, opsi.tetapDiRel);
  }
  function kembaliLayar() {
    if (tumpukan.length > 1) { tumpukan.pop(); render(true); return true; }
    if (layarSekarang().nama !== 'beranda') { tumpukan = [{ nama: 'beranda', param: {} }]; render(false); return true; }
    return false;
  }
  function render(pulih, tetapDiRel) {
    var e = layarSekarang(), V = LAYAR[e.nama];
    daftarKonteks = { riw: daftarKonteks.riw, fav: daftarKonteks.fav };
    $('#judulLayar').textContent = V.judul(e.param);
    $('#judulKecil').textContent = V.kecil ? V.kecil(e.param) : 'NUSA TV';
    layarEl.innerHTML = V.html(e.param);
    $$('.kisi[data-konteks]', layarEl).forEach(function (k) { isiKisi(k, pulih && e.param.n ? e.param.n : 0); });
    $$('.rel-item').forEach(function (b) { b.classList.toggle('aktif', b.getAttribute('data-layar') === akarRel(e.nama)); });
    perbaruiTandaOrtu();
    isiEl.scrollTop = pulih && e.gulir ? e.gulir : 0;
    var dalamRel = fokusSaatIni && doc.body.contains(fokusSaatIni) && zona(fokusSaatIni) === 'rel';
    // Data datang belakangan: jangan rebut fokus yang sengaja diletakkan di menu samping.
    if (dalamRel && (pulih || tetapDiRel) && !fokusCadanganRel) return;
    var t = null;
    if (pulih && e.fokus) t = cariKunci(e.fokus, layarEl);
    if (!t && V.fokusAwal) t = $(V.fokusAwal, layarEl);
    if (!t) t = $('[data-f]', layarEl);
    fokusCadanganRel = false;
    if (!t) { t = $('.rel-item.aktif') || $('.rel-item'); fokusCadanganRel = true; }
    fokus(t);
  }
  function akarRel(n) { return n === 'daftar' || n === 'detail' ? 'kategori' : n; }
  function segarkanBilaPerlu() {
    if (!layarEl || $('#aplikasi').hidden) return;
    var e = layarSekarang(); if (!e) return;
    if (['beranda', 'kategori', 'daftar', 'cari', 'orangtua', 'detail'].indexOf(e.nama) < 0) return;
    e.fokus = kunciFokus(); e.gulir = isiEl.scrollTop;
    render(true);
  }
  function cariKunci(k, akar) {
    var semua = $$('[data-k]', akar || doc);
    for (var i = 0; i < semua.length; i++) if (semua[i].getAttribute('data-k') === k) return semua[i];
    return null;
  }

  /* ================================================================ Fokus & navigasi spasial */
  var fokusSaatIni = null, fokusIsiTerakhir = null, fokusCadanganRel = false;
  function terlihatEl(el) {
    if (!el || el.disabled) return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  function zona(el) { var z = el && el.closest ? el.closest('[data-zona]') : null; return z ? z.getAttribute('data-zona') : 'lain'; }
  function kunciFokus() { return fokusSaatIni && doc.body.contains(fokusSaatIni) ? fokusSaatIni.getAttribute('data-k') : null; }
  function fokus(el, tanpaGulir) {
    if (!el) return;
    if (fokusSaatIni && fokusSaatIni !== el) fokusSaatIni.classList.remove('fokus');
    fokusSaatIni = el;
    el.classList.add('fokus');
    try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) { /* lewati */ } }
    if (zona(el) === 'isi') fokusIsiTerakhir = el;
    if (!tanpaGulir) gulirKeTengah(el);
    periksaMuatLagi(el);
  }
  function cakupan() {
    if (!$('#dialog').hidden) return $('#dialogIsi');
    if (!$('#pemutar').hidden) {
      if (!$('#pGalat').hidden) return $('#pGalat');
      if (!$('#pPanel').hidden) return $('#pPanel');
      return $('#pLapis');
    }
    if (!$('#splash').hidden) return $('#splash');
    return $('#aplikasi');
  }
  function geser(arah) {
    var sc = cakupan();
    var semua = $$('[data-f]', sc).filter(terlihatEl);
    var cur = fokusSaatIni;
    if (!cur || !sc.contains(cur) || !terlihatEl(cur)) { fokus(semua[0]); return; }
    var zc = zona(cur);
    if (zc === 'rel' && arah === 'kanan') {
      var t = (fokusIsiTerakhir && doc.body.contains(fokusIsiTerakhir) && terlihatEl(fokusIsiTerakhir)) ? fokusIsiTerakhir : ($(LAYAR[layarSekarang().nama].fokusAwal || '[data-f]', layarEl) || $('[data-f]', layarEl));
      if (t) fokus(t);
      return;
    }
    var r = cur.getBoundingClientRect();
    var horiz = arah === 'kiri' || arah === 'kanan';
    var cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
    var terbaik = null, skorTerbaik = Infinity;
    var bebasBaris = false;
    var nilai = function (el) {
      if (el === cur) return;
      var ze = zona(el);
      if (!horiz && ze !== zc) return;
      var b = el.getBoundingClientRect();
      var bx = (b.left + b.right) / 2, by = (b.top + b.bottom) / 2, utama;
      if (arah === 'kanan') { if (bx <= cx + 1) return; utama = Math.max(0, b.left - r.right); }
      else if (arah === 'kiri') { if (bx >= cx - 1) return; utama = Math.max(0, r.left - b.right); }
      else if (arah === 'bawah') { if (by <= cy + 1) return; utama = Math.max(0, b.top - r.bottom); }
      else { if (by >= cy - 1) return; utama = Math.max(0, r.top - b.bottom); }
      var samping;
      if (horiz) {
        var tumpang = Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top);
        if (tumpang <= 0 && ze === zc && !bebasBaris) return;      // tetap di baris yang sama
        samping = Math.abs(by - cy);
      } else { samping = Math.abs(bx - cx); }
      var skor = utama + samping * 2 + (ze !== zc ? 400 : 0);
      if (skor < skorTerbaik) { skorTerbaik = skor; terbaik = el; }
    };
    semua.forEach(nilai);
    // Dari papan ketik boleh melompat ke hasil walau barisnya tidak sejajar.
    if (!terbaik && horiz && cur.closest('[data-lompat]')) { bebasBaris = true; semua.forEach(nilai); }
    if (!terbaik && arah === 'kiri' && zc === 'isi') terbaik = $('.rel-item.aktif') || $('.rel-item');
    if (terbaik) fokus(terbaik);
  }
  var gerakHalus = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function gulirKe(p, sumbu, nilai) {
    var o = {}; o[sumbu] = nilai; o.behavior = gerakHalus ? 'smooth' : 'auto';
    if (p.scrollTo) { try { p.scrollTo(o); return; } catch (e) { /* lama */ } }
    if (sumbu === 'left') p.scrollLeft = nilai; else p.scrollTop = nilai;
  }
  // Selalu gulirkan elemen yang difokus ke tengah layar / tengah baris.
  function gulirKeTengah(el) {
    var p = el.parentElement;
    while (p && p !== doc.body) {
      var g = p.getAttribute && p.getAttribute('data-gulir');
      if (g) {
        var pr = p.getBoundingClientRect(), r = el.getBoundingClientRect();
        if (g.indexOf('x') >= 0) gulirKe(p, 'left', p.scrollLeft + ((r.left + r.right) / 2 - (pr.left + pr.right) / 2));
        if (g.indexOf('y') >= 0) gulirKe(p, 'top', p.scrollTop + ((r.top + r.bottom) / 2 - (pr.top + pr.bottom) / 2));
      }
      p = p.parentElement;
    }
  }

  /* ================================================================ Tombol remote */
  var TOMBOL = {
    37: 'kiri', 38: 'atas', 39: 'kanan', 40: 'bawah', 13: 'ok',
    8: 'kembali', 27: 'kembali', 461: 'kembali', 10009: 'kembali',
    33: 'chNaik', 34: 'chTurun', 427: 'chNaik', 428: 'chTurun',
    415: 'putar', 19: 'jeda', 10252: 'putarJeda', 179: 'putarJeda', 413: 'stop'
  };
  var NAMA_TOMBOL = {
    ArrowLeft: 'kiri', ArrowUp: 'atas', ArrowRight: 'kanan', ArrowDown: 'bawah', Left: 'kiri', Up: 'atas', Right: 'kanan', Down: 'bawah',
    Enter: 'ok', Escape: 'kembali', Esc: 'kembali', Backspace: 'kembali', GoBack: 'kembali', XF86Back: 'kembali', BrowserBack: 'kembali',
    MediaPlayPause: 'putarJeda', MediaPlay: 'putar', MediaPause: 'jeda', ChannelUp: 'chNaik', ChannelDown: 'chTurun'
  };
  function angkaTombol(e) {
    var c = e.keyCode;
    if (c >= 48 && c <= 57 && !e.shiftKey) return String(c - 48);
    if (c >= 96 && c <= 105) return String(c - 96);
    return null;
  }
  function tekan(e) {
    var t = TOMBOL[e.keyCode] || NAMA_TOMBOL[e.key];
    var dlg = !$('#dialog').hidden, ptr = !$('#pemutar').hidden;

    // Angka: PIN di dialog
    var n = angkaTombol(e);
    if (n != null && dlg && pinSt) { e.preventDefault(); tekanPin(n); return; }

    // Ketik langsung (keyboard fisik) di layar Cari
    if (!t && !dlg && !ptr && $('#splash').hidden && layarSekarang() && layarSekarang().nama === 'cari' && e.key && e.key.length === 1 && /[\w ]/.test(e.key)) {
      e.preventDefault(); ketik(e.key.toLowerCase()); return;
    }
    if (!t) return;
    e.preventDefault();

    if (ptr && !dlg) { tekanPemutar(t); return; }

    if (t === 'ok') { if (fokusSaatIni && cakupan().contains(fokusSaatIni)) fokusSaatIni.click(); else geser('bawah'); return; }
    if (t === 'kembali') { kembali(); return; }
    if (t === 'kiri' || t === 'kanan' || t === 'atas' || t === 'bawah') { geser(t); return; }
  }
  function kembali() {
    if (!$('#dialog').hidden) { tutupDialog(true); return; }
    if (!$('#splash').hidden) return;
    if (fokusSaatIni && zona(fokusSaatIni) === 'rel' && fokusIsiTerakhir && doc.body.contains(fokusIsiTerakhir)) { fokus(fokusIsiTerakhir); return; }
    if (!kembaliLayar()) tanyaKeluar();
  }
  function tanyaKeluar() {
    konfirmasi({ ikon: 'exit', judul: 'Keluar dari NUSA TV?', teks: 'Anda bisa kembali kapan saja dari menu aplikasi TV.', ya: 'Keluar', tidak: 'Batal', bahaya: true, lalu: keluarAplikasi });
  }
  function keluarAplikasi() {
    try { if (window.tizen && tizen.application) { tizen.application.getCurrentApplication().exit(); return; } } catch (e) { /* lewati */ }
    try { if (window.webOS && webOS.platformBack) { webOS.platformBack(); return; } } catch (e) { /* lewati */ }
    try { window.close(); } catch (e) { /* lewati */ }
    setTimeout(function () { toast('Tekan tombol Home pada remote untuk keluar.'); }, 300);
  }
  function daftarkanTombolTizen() {
    try {
      if (window.tizen && tizen.tvinputdevice) {
        ['MediaPlayPause', 'MediaPlay', 'MediaPause', 'MediaStop', 'ChannelUp', 'ChannelDown', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].forEach(function (k) {
          try { tizen.tvinputdevice.registerKey(k); } catch (e) { /* tidak didukung */ }
        });
      }
    } catch (e) { /* bukan Tizen */ }
  }

  /* ================================================================ Aksi */
  var AKSI = {
    ke: function (el) {
      var l = el.getAttribute('data-layar');
      var akar = el.getAttribute('data-akar') === '1';
      var p = {};
      if (el.getAttribute('data-kat')) p.kat = el.getAttribute('data-kat');
      ke(l, p, { akar: akar });
    },
    putar: function (el) {
      var ch = cariChannel(el.getAttribute('data-id'));
      if (!ch) return;
      var konteks = el.getAttribute('data-konteks');
      var list = daftarKonteks[konteks] || [ch];
      var i = list.indexOf(ch); if (i < 0) { list = [ch]; i = 0; }
      putarChannel(ch, list, i, 0);
    },
    sumber: function (el) {
      var ch = cariChannel(el.getAttribute('data-id'));
      if (ch) putarChannel(ch, [ch], 0, +el.getAttribute('data-s'));
    },
    detail: function (el) { ke('detail', { id: el.getAttribute('data-id') }); },
    favorit: function (el) {
      var ch = cariChannel(el.getAttribute('data-id')); if (!ch) return;
      aturFavorit(ch);
      var e = layarSekarang(); e.fokus = kunciFokus(); e.gulir = isiEl.scrollTop; render(true);
    },
    negara: function (el) {
      var kode = el.getAttribute('data-kode');
      if (kode === dataNegara.kode) { ke('beranda', {}, { akar: true }); return; }
      S.negara = kode; simpan();
      muatNegara(kode);
      toast('Negara diganti ke ' + namaNegara(kode, (entriNegara(kode) || {}).nama));
      ke('beranda', {}, { akar: true });
    },
    chip: function (el) {
      var e = layarSekarang();
      e.param = { kat: el.getAttribute('data-kat') };
      e.fokus = el.getAttribute('data-k'); e.gulir = 0;
      render(true);
    },
    kb: function (el) { ketik(el.getAttribute('data-c')); },
    muatUlang: function () { muatNegara(dataNegara.kode || S.negara); render(false); },
    mulaiUlang: function () { mulai(); },
    keluar: function () { tanyaKeluar(); },
    hapusRiwayat: function () {
      konfirmasi({ ikon: 'history', judul: 'Hapus semua riwayat?', teks: 'Daftar channel yang pernah ditonton akan dikosongkan.', ya: 'Hapus', tidak: 'Batal', bahaya: true, lalu: function () { S.riwayat = []; simpan(); toast('Riwayat sudah dihapus'); render(false); } });
    },
    aturKualitas: function () { pilihKualitas(function () { render(true); }); },
    aturPindah: function () { S.atur.pindahOtomatis = !S.atur.pindahOtomatis; simpan(); segarkanSini(); },
    aturOverlay: function () { var v = [5, 10, 15]; S.atur.overlay = v[(v.indexOf(S.atur.overlay) + 1) % v.length]; simpan(); segarkanSini(); },
    aturHuruf: function () { S.atur.huruf = S.atur.huruf === 'sangat' ? 'besar' : 'sangat'; simpan(); pasangSetelan(); segarkanSini(); },
    aturKontras: function () { S.atur.kontras = !S.atur.kontras; simpan(); pasangSetelan(); segarkanSini(); },
    ortuAktif: function () {
      if (S.ortu.aktif) {
        denganPin('Untuk mematikan kunci orang tua', function () { S.ortu.aktif = false; simpan(); toast('Kunci orang tua dimatikan'); segarkanSini(); });
      } else if (!S.ortu.pin) {
        bukaPin({ mode: 'atur', judul: 'Buat PIN orang tua', sub: 'Pilih 4 angka yang mudah Anda ingat, tapi tidak mudah ditebak anak.', lalu: function () { S.ortu.aktif = true; simpan(); toast('Kunci orang tua aktif'); segarkanSini(); } });
      } else { S.ortu.aktif = true; dibukaSesi = {}; simpan(); toast('Kunci orang tua aktif'); segarkanSini(); }
    },
    ortuPin: function () {
      var buat = function () { bukaPin({ mode: 'atur', judul: S.ortu.pin ? 'Buat PIN baru' : 'Buat PIN orang tua', sub: 'Masukkan 4 angka.', lalu: function () { toast('PIN sudah disimpan'); segarkanSini(); } }); };
      if (S.ortu.pin) bukaPin({ mode: 'cek', judul: 'Masukkan PIN lama', sub: 'Untuk mengubah PIN orang tua', lalu: function () { setTimeout(buat, 60); } });
      else buat();
    },
    ortuBuka: function () {
      denganPin('Untuk mengubah pengaturan ini', function () { S.ortu.pinSaatBuka = !S.ortu.pinSaatBuka; simpan(); segarkanSini(); });
    },
    ortuBatas: function (el) {
      var v = el.getAttribute('data-v'), urut = ['semua', '7', '13', '18'];
      var longgar = urut.indexOf(v) > urut.indexOf(S.ortu.batas);
      var lakukan = function () { S.ortu.batas = v; dibukaSesi = {}; simpan(); toast('Batas usia: ' + LABEL_BATAS[v]); segarkanSini(); };
      if (longgar) denganPin('Untuk melonggarkan batas usia', lakukan); else lakukan();
    },
    ortuMode: function (el) {
      var v = el.getAttribute('data-v');
      var lakukan = function () { S.ortu.mode = v; simpan(); segarkanSini(); };
      if (v === 'kunci' && S.ortu.mode === 'sembunyi') denganPin('Untuk menampilkan channel yang terkunci', lakukan); else lakukan();
    },
    ortuBlokir: function (el) {
      var v = el.getAttribute('data-v'), ada = S.ortu.blokir.indexOf(v) >= 0;
      var lakukan = function () {
        if (ada) S.ortu.blokir = S.ortu.blokir.filter(function (x) { return x !== v; }); else S.ortu.blokir.push(v);
        simpan(); toast((ada ? 'Kategori dibuka: ' : 'Kategori diblokir: ') + namaKat(v)); segarkanSini();
      };
      if (ada) denganPin('Untuk membuka blokir kategori', lakukan); else lakukan();
    },
    dlg: function (el) { var f = dialogAksi[+el.getAttribute('data-n')]; if (f) f(); },
    pin: function (el) { tekanPin(el.getAttribute('data-n')); },
    // Pemutar
    pSebelum: function () { gantiChannel(-1); },
    pBerikut: function () { gantiChannel(1); },
    pJeda: function () { jedaAtauPutar(); },
    pSumber: function () { if (P.ch && (P.ch.sumber || []).length > 1) { toast('Mencoba sumber berikutnya…'); mulaiSumber((P.sumberKe + 1) % P.ch.sumber.length, true); } else toast('Channel ini hanya punya satu sumber siaran'); },
    pKualitas: function () { pilihKualitas(function () { terapkanKualitas(); tampilLapis(); }); },
    pFavorit: function () { if (P.ch) { aturFavorit(P.ch); perbaruiInfoPemutar(); } },
    pPanel: function () { bukaPanel(); },
    pInfo: function () { var id = P.ch && P.ch.id; tutupPemutar(true); if (id) ke('detail', { id: id }); },
    pUlang: function () { $('#pGalat').hidden = true; mulaiSumber(0); },
    pTutup: function () { tutupPemutar(); },
    pPilih: function (el) { var i = +el.getAttribute('data-i'); tutupPanel(); putarChannel(P.daftar[i], P.daftar, i, 0); }
  };
  function segarkanSini() { var e = layarSekarang(); e.fokus = kunciFokus(); e.gulir = isiEl.scrollTop; render(true); }

  /* ================================================================ Cari */
  function ketik(c) {
    var e = layarSekarang(); var q = e.param.q || '';
    if (c === 'hapus') q = q.slice(0, -1);
    else if (c === 'bersih') q = '';
    else if (q.length < 30) q += c;
    e.param.q = q;
    $('#cariKotak').innerHTML = ikon('search') + teksCari(q);
    clearTimeout(ketik.t);
    ketik.t = setTimeout(function () {
      $('#hasilCari').innerHTML = hasilCari(q);
      var k = $('#kisiCari'); if (k) isiKisi(k);
    }, 180);
  }

  /* ================================================================ Dialog */
  var dialogAksi = [], dialogSebelum = null, dialogTutup = null;
  function bukaDialog(html, opsi) {
    opsi = opsi || {};
    if ($('#dialog').hidden) dialogSebelum = fokusSaatIni;
    dialogTutup = opsi.onTutup || null;
    var d = $('#dialogIsi');
    d.className = 'dialog' + (opsi.kelas ? ' ' + opsi.kelas : '');
    d.innerHTML = html;
    $('#dialog').hidden = false;
    fokus($(opsi.fokus || '[data-f]', d) || $('[data-f]', d));
  }
  function tutupDialog(batal) {
    if ($('#dialog').hidden) return;
    $('#dialog').hidden = true;
    $('#dialogIsi').innerHTML = '';
    pinSt = null;
    var f = dialogTutup; dialogTutup = null;
    if (dialogSebelum && doc.body.contains(dialogSebelum) && terlihatEl(dialogSebelum)) fokus(dialogSebelum, true);
    else { var s = $('[data-f]', cakupan()); if (s) fokus(s); }
    if (batal && f) f();
  }
  function konfirmasi(o) {
    dialogAksi = [function () { tutupDialog(true); }, function () { tutupDialog(false); o.lalu(); }];
    bukaDialog('<div class="ikon-dialog' + (o.bahaya ? ' merah' : '') + '">' + ikon(o.ikon || 'info') + '</div><h2>' + esc(o.judul) + '</h2><p class="dialog-teks">' + esc(o.teks) + '</p>' +
      '<div class="dialog-tombol"><button type="button" class="tombol" data-f data-k="d:0" data-aksi="dlg" data-n="0">' + esc(o.tidak || 'Batal') + '</button>' +
      '<button type="button" class="tombol tombol-utama" data-f data-k="d:1" data-aksi="dlg" data-n="1">' + esc(o.ya || 'Ya') + '</button></div>', { fokus: o.fokusYa ? '[data-n="1"]' : '[data-n="0"]', onTutup: o.batal });
  }
  function pilihKualitas(lalu) {
    dialogAksi = PILIH_KUALITAS.map(function (p) { return function () { S.atur.kualitas = p[0]; simpan(); tutupDialog(false); toast('Kualitas gambar: ' + p[1]); if (lalu) lalu(); }; });
    var html = '<div class="ikon-dialog">' + ikon('hd') + '</div><h2>Kualitas gambar</h2><p class="dialog-teks">Pilih “Otomatis” agar hemat kuota namun tetap Full HD saat internet kencang.</p><div class="pilihan">';
    PILIH_KUALITAS.forEach(function (p, i) {
      var pilih = S.atur.kualitas === p[0];
      html += baris({ k: 'q:' + p[0], aksi: 'dlg', attr: 'data-n="' + i + '"', ikon: pilih ? 'check' : 'hd', judul: p[1], ket: p[2], nilai: pilih ? 'Dipilih' : '' });
    });
    bukaDialog(html + '</div>', { fokus: '[data-k="q:' + S.atur.kualitas + '"]' });
  }

  // tv_15 · PIN dengan papan angka di layar (juga menerima tombol angka remote)
  var pinSt = null;
  function bukaPin(o) {
    pinSt = { mode: o.mode, judul: o.judul, sub: o.sub || '', lalu: o.lalu, isi: '', tahap: 1, pertama: '' };
    var tombol = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'hapus', '0', 'batal'];
    var html = '<div class="ikon-dialog">' + ikon('shield') + '</div><h2 id="pinJudul">' + esc(o.judul) + '</h2><p id="pinSub" class="dialog-teks">' + esc(o.sub || '') + '</p>' +
      '<div class="pin-titik" id="pinTitik"><span></span><span></span><span></span><span></span></div><p class="pin-galat" id="pinGalat" role="alert"></p><div class="papan-pin">';
    tombol.forEach(function (t) {
      var label = t === 'hapus' ? ikon('hapus') : t === 'batal' ? 'Batal' : t;
      html += '<button type="button" class="tuts' + (t.length > 1 ? ' kecil' : '') + '" data-f data-k="pin:' + t + '" data-aksi="pin" data-n="' + t + '" aria-label="' + (t === 'hapus' ? 'Hapus angka' : t) + '">' + label + '</button>';
    });
    bukaDialog(html + '</div>', { fokus: '[data-n="1"]', onTutup: o.batal, kelas: 'dialog-pin' });
  }
  function tekanPin(n) {
    if (!pinSt) return;
    if (n === 'batal') { tutupDialog(true); return; }
    if (n === 'hapus') { pinSt.isi = pinSt.isi.slice(0, -1); titikPin(); return; }
    if (pinSt.isi.length >= 4) return;
    pinSt.isi += n; $('#pinGalat').textContent = ''; titikPin();
    if (pinSt.isi.length === 4) setTimeout(selesaiPin, 180);
  }
  function titikPin() { $$('#pinTitik span').forEach(function (s, i) { s.classList.toggle('isi', i < pinSt.isi.length); }); }
  function salahPin(teks) {
    pinSt.isi = ''; titikPin();
    $('#pinGalat').textContent = teks;
    var t = $('#pinTitik'); t.classList.remove('goyang'); void t.offsetWidth; t.classList.add('goyang');
  }
  function selesaiPin() {
    var p = pinSt; if (!p || p.isi.length < 4) return;
    if (p.mode === 'cek') {
      if (p.isi === S.ortu.pin) { var f = p.lalu; tutupDialog(false); if (f) f(); }
      else salahPin('PIN salah. Coba lagi.');
      return;
    }
    if (p.tahap === 1) {
      p.pertama = p.isi; p.isi = ''; p.tahap = 2; titikPin();
      $('#pinJudul').textContent = 'Ulangi PIN';
      $('#pinSub').textContent = 'Masukkan 4 angka yang sama sekali lagi untuk memastikan.';
      return;
    }
    if (p.isi === p.pertama) { S.ortu.pin = p.isi; simpan(); var g = p.lalu; tutupDialog(false); if (g) g(); }
    else { p.tahap = 1; p.pertama = ''; $('#pinJudul').textContent = p.judul; $('#pinSub').textContent = p.sub; salahPin('PIN tidak sama. Ulangi dari awal.'); }
  }

  /* ================================================================ Toast */
  var toastT = null;
  function toast(teks) {
    var t = $('#toast'); t.textContent = teks; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 3500);
  }

  /* ================================================================ Pemutar (tv_08 · tv_09 · tv_10) */
  // Hemat kuota tapi tetap bisa Full HD:
  //   startLevel -1          → hls.js memilih level awal sendiri dari perkiraan kecepatan
  //   capLevelToPlayerSize   → tidak mengunduh resolusi melebihi ukuran layar pemutar
  //   maxBufferLength 20     → tidak menimbun data yang belum tentu ditonton
  var OPSI_HLS = { startLevel: -1, capLevelToPlayerSize: true, maxBufferLength: 20, maxMaxBufferLength: 40, backBufferLength: 30, lowLatencyMode: false };
  var P = { hls: null, ch: null, daftar: [], idx: 0, sumberKe: 0, jaga: null, lapisT: null, sebelum: null, pulihMedia: false, token: 0 };
  var video;

  function putarChannel(ch, daftar, idx, sumberKe) {
    if (!ch) return;
    var lanjut = function () { mulaiPutar(ch, daftar, idx, sumberKe); };
    if (terkunci(ch)) {
      bukaPin({ mode: 'cek', judul: 'Channel terkunci', sub: alasanKunci(ch) + '. Masukkan PIN orang tua untuk menonton “' + ch.nama + '”.', lalu: function () { dibukaSesi[ch.id] = true; lanjut(); } });
      return;
    }
    if (dewasa(ch) && !S.ortu.aktif && !setujuDewasa[ch.id]) {
      konfirmasi({ ikon: 'alert', bahaya: true, judul: 'Konten dewasa (18+)', teks: '“' + ch.nama + '” berisi tayangan khusus dewasa. Lanjutkan hanya bila tidak ada anak yang ikut menonton.', ya: 'Saya 18+, lanjutkan', tidak: 'Batal', lalu: function () { setujuDewasa[ch.id] = true; lanjut(); } });
      return;
    }
    lanjut();
  }
  function mulaiPutar(ch, daftar, idx, sumberKe) {
    if ($('#pemutar').hidden) P.sebelum = fokusSaatIni;
    P.ch = ch; P.daftar = daftar && daftar.length ? daftar : [ch]; P.idx = idx || 0;
    petaChannel[ch.id] = petaChannel[ch.id] || ch;
    $('#pemutar').hidden = false;
    $('#pGalat').hidden = true;
    tutupPanel(true);
    perbaruiInfoPemutar();
    tampilLapis();
    fokus($('#pTombolJeda'), true);
    mulaiSumber(sumberKe || 0);
  }
  function hentikanVideo() {
    clearTimeout(P.jaga);
    if (P.hls) { try { P.hls.destroy(); } catch (e) { /* lewati */ } P.hls = null; }
    video.onerror = null;
    try { video.pause(); } catch (e) { /* lewati */ }
    video.removeAttribute('src');
    try { video.load(); } catch (e) { /* lewati */ }
  }
  function status(teks, putaran) {
    var s = $('#pStatus');
    if (!teks) { s.hidden = true; return; }
    s.hidden = false; $('#pStatusTeks').textContent = teks;
    $('.p-putaran', s).style.display = putaran === false ? 'none' : '';
  }
  function mulaiSumber(i, manual) {
    var ch = P.ch, n = (ch.sumber || []).length;
    var token = ++P.token;
    hentikanVideo();
    P.sumberKe = i; P.pulihMedia = false;
    $('#pGalat').hidden = true;
    perbaruiInfoPemutar();
    if (!n) { tampilGalat('Channel ini belum punya sumber siaran.'); return; }
    var s = ch.sumber[i];
    status('Menghubungkan… (sumber ' + (i + 1) + ' dari ' + n + ')');
    var url = lewatProxy(s.url);
    var gagal = function (alasan) {
      if (token !== P.token) return;
      P.token++;
      if (S.atur.pindahOtomatis && i + 1 < n) {
        toast('Sumber ' + (i + 1) + ' gagal. Pindah ke sumber ' + (i + 2) + ' dari ' + n + '…');
        mulaiSumber(i + 1);
      } else {
        hentikanVideo();
        tampilGalat((n > 1 ? (S.atur.pindahOtomatis ? 'Semua ' + n + ' sumber siaran sudah dicoba. ' : 'Sumber ' + (i + 1) + ' dari ' + n + ' gagal. ') : '') + (alasan || 'Siaran mungkin sedang tidak mengudara atau sambungan internet terputus.'));
      }
    };
    P.jaga = setTimeout(function () { gagal('Siaran tidak merespons.'); }, 20000);
    var Hls = window.Hls;
    if (Hls && Hls.isSupported()) {
      var hls = new Hls(OPSI_HLS);
      P.hls = hls;
      hls.on(Hls.Events.MANIFEST_PARSED, function () {
        if (token !== P.token) return;
        terapkanKualitas();
        var pr = video.play(); if (pr && pr.catch) pr.catch(function () { /* autoplay diblokir */ });
      });
      hls.on(Hls.Events.LEVEL_SWITCHED, function (_e, d) {
        var l = hls.levels && hls.levels[d.level];
        $('#pKualitas').textContent = labelKualitas(S.atur.kualitas) + (l && l.height ? ' · ' + l.height + 'p' : '');
      });
      hls.on(Hls.Events.ERROR, function (_e, d) {
        if (!d || !d.fatal || token !== P.token) return;
        if (d.type === Hls.ErrorTypes.MEDIA_ERROR && !P.pulihMedia) { P.pulihMedia = true; try { hls.recoverMediaError(); return; } catch (e) { /* lanjut gagal */ } }
        gagal();
      });
      hls.loadSource(url);
      hls.attachMedia(video);
    } else if (video.canPlayType && video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = url;
      video.onerror = function () { gagal(); };
      var pr = video.play(); if (pr && pr.catch) pr.catch(function () { /* lewati */ });
    } else {
      clearTimeout(P.jaga);
      tampilGalat('Perangkat ini belum mendukung pemutar siaran HLS.');
    }
    if (manual) tampilLapis();
  }
  function terapkanKualitas() {
    var h = P.hls; if (!h || !h.levels) return;
    var batas = BATAS_KUALITAS[S.atur.kualitas];
    if (!batas) { h.currentLevel = -1; h.autoLevelCapping = -1; }
    else {
      var idx = -1;
      h.levels.forEach(function (l, i) { if ((l.height || 0) <= batas && (idx < 0 || (l.height || 0) > (h.levels[idx].height || 0))) idx = i; });
      h.currentLevel = idx;
    }
    $('#pKualitas').textContent = labelKualitas(S.atur.kualitas);
  }
  function tampilGalat(teks) {
    clearTimeout(P.jaga);
    status('');
    tutupPanel(true);
    $('#pGalatTeks').textContent = teks;
    $('#pGalat').hidden = false;
    $('#pLapis').classList.remove('sembunyi');
    clearTimeout(P.lapisT);
    fokus($('[data-k="g:ulang"]'), true);
  }
  function perbaruiInfoPemutar() {
    var ch = P.ch; if (!ch) return;
    $('#pLogo').innerHTML = logoHtml(ch);
    $('#pNama').textContent = ch.nama;
    $('#pDewasa').hidden = !dewasa(ch);
    var n = (ch.sumber || []).length;
    $('#pMeta').textContent = labelKategori(ch) + ' · ' + namaNegara(ch.negara, ch.negaraNama) + ' · Sumber ' + (P.sumberKe + 1) + ' dari ' + n + (P.daftar.length > 1 ? ' · Channel ' + (P.idx + 1) + ' dari ' + P.daftar.length : '');
    $('#pSumberLabel').textContent = 'Sumber ' + (P.sumberKe + 1) + '/' + Math.max(1, n);
    var fav = favorit(ch.id);
    $('#pTombolFavorit').innerHTML = ikon(fav ? 'heartFull' : 'heart') + '<span>' + (fav ? 'Tersimpan' : 'Simpan') + '</span>';
    $('#pKualitas').textContent = labelKualitas(S.atur.kualitas);
  }
  function perbaruiJeda() {
    var b = $('#pTombolJeda'); var jeda = video.paused;
    b.innerHTML = ikon(jeda ? 'play' : 'pause') + '<span>' + (jeda ? 'Putar' : 'Jeda') + '</span>';
  }
  function jedaAtauPutar() {
    if (!P.ch) return;
    if (video.paused) { var pr = video.play(); if (pr && pr.catch) pr.catch(function () { /* lewati */ }); } else video.pause();
    tampilLapis();
  }
  function tampilLapis() {
    var l = $('#pLapis'); l.classList.remove('sembunyi');
    clearTimeout(P.lapisT);
    P.lapisT = setTimeout(function () {
      if (!video.paused && $('#pPanel').hidden && $('#pGalat').hidden && $('#dialog').hidden && $('#pStatus').hidden) l.classList.add('sembunyi');
    }, (S.atur.overlay || 5) * 1000);
  }
  function lapisTampil() { return !$('#pLapis').classList.contains('sembunyi'); }
  function gantiChannel(d) {
    var n = P.daftar.length; if (n < 2) { toast('Tidak ada channel lain di daftar ini'); return; }
    var i = P.idx;
    for (var k = 0; k < n; k++) {
      i = (i + d + n) % n;
      var c = P.daftar[i];
      if (c && terlihat(c) && !terkunci(c) && !(dewasa(c) && !setujuDewasa[c.id] && !S.ortu.aktif)) { mulaiPutar(c, P.daftar, i, 0); return; }
    }
  }
  function bukaPanel() {
    var html = '';
    P.daftar.forEach(function (c, i) {
      html += baris({ k: 'pp:' + i, aksi: 'pPilih', attr: 'data-i="' + i + '"', logo: c, judul: (i + 1) + '. ' + c.nama + (dewasa(c) ? '  · 18+' : ''), ket: labelKategori(c), nilai: terkunci(c) ? ikon('lock') : (i === P.idx ? '<span class="lencana-langsung"><i></i>DIPUTAR</span>' : '') });
    });
    $('#pPanelIsi').innerHTML = html;
    $('#pPanelSub').textContent = P.daftar.length + ' channel · ▲▼ pilih, OK putar';
    $('#pPanel').hidden = false;
    var cur = $('[data-k="pp:' + P.idx + '"]', $('#pPanel'));
    if (cur) cur.classList.add('sedang');
    $('#pLapis').classList.remove('sembunyi'); clearTimeout(P.lapisT);
    fokus(cur || $('[data-f]', $('#pPanel')));
  }
  function tutupPanel(diam) {
    if ($('#pPanel').hidden) return;
    $('#pPanel').hidden = true; $('#pPanelIsi').innerHTML = '';
    if (!diam) { tampilLapis(); fokus($('[data-k="p:daftar"]'), true); }
  }
  function tutupPemutar(tanpaFokus) {
    P.token++;
    hentikanVideo(); status('');
    clearTimeout(P.lapisT);
    tutupPanel(true);
    $('#pemutar').hidden = true;
    P.ch = null;
    if (!tanpaFokus) {
      var e = layarSekarang();
      if (e && ['beranda', 'riwayat', 'detail', 'saya', 'orangtua'].indexOf(e.nama) >= 0) { e.fokus = P.sebelum ? P.sebelum.getAttribute('data-k') : null; e.gulir = isiEl.scrollTop; render(true); }
      else if (P.sebelum && doc.body.contains(P.sebelum)) fokus(P.sebelum);
      else { var t = $('[data-f]', layarEl); if (t) fokus(t); }
    }
  }
  function tekanPemutar(t) {
    if (t === 'chNaik') { gantiChannel(1); return; }
    if (t === 'chTurun') { gantiChannel(-1); return; }
    if (t === 'putarJeda') { jedaAtauPutar(); return; }
    if (t === 'putar') { if (video.paused) jedaAtauPutar(); return; }
    if (t === 'jeda') { if (!video.paused) jedaAtauPutar(); return; }
    if (t === 'stop') { tutupPemutar(); return; }
    if (t === 'kembali') {
      if (!$('#pPanel').hidden) { tutupPanel(); return; }
      tutupPemutar(); return;
    }
    var galat = !$('#pGalat').hidden, panel = !$('#pPanel').hidden;
    if (!galat && !panel && !lapisTampil()) {
      if (t === 'atas') { gantiChannel(-1); return; }
      if (t === 'bawah') { gantiChannel(1); return; }
      tampilLapis(); if (!cakupan().contains(fokusSaatIni)) fokus($('#pTombolJeda'), true);
      return;
    }
    if (!galat && !panel) tampilLapis();
    if (t === 'ok') { if (fokusSaatIni && cakupan().contains(fokusSaatIni)) fokusSaatIni.click(); return; }
    geser(t);
  }

  /* ================================================================ Mulai */
  function jam() {
    var d = new Date();
    var s = ('0' + d.getHours()).slice(-2) + '.' + ('0' + d.getMinutes()).slice(-2);
    $('#jam').textContent = s; $('#pJam').textContent = s;
  }
  function mulai() {
    $('#splash').hidden = false;
    $('#splashGalat').hidden = true;
    $('.splash-bilah').style.display = '';
    $('#splashTeks').textContent = 'Memuat daftar channel…';
    $('#aplikasi').hidden = true;
    var minimal = new Promise(function (ok) { setTimeout(ok, 900); });
    var tema = ambilJSON('data/schema/tema.json').then(pasangTema, function () { /* pakai cadangan gelap */ });
    Promise.all([ambilJSON('data/channels/index.json'), tema, minimal]).then(function (r) {
      indeks = r[0] || { negara: [] };
      if (!indeks.negara || !indeks.negara.length) throw new Error('Indeks kosong');
      muatNegara(S.negara || 'ID');
      $('#splash').hidden = true;
      $('#aplikasi').hidden = false;
      tumpukan = [];
      ke('beranda', {}, { akar: true });
      // Tautan langsung ke layar tertentu, mis. index.html#orangtua
      var h = String(location.hash || '').replace('#', '');
      if (h && h !== 'beranda' && h !== 'detail' && LAYAR[h]) ke(h, {});
      if (S.ortu.aktif && S.ortu.pin && S.ortu.pinSaatBuka) {
        bukaPin({ mode: 'cek', judul: 'Selamat datang di NUSA TV', sub: 'Masukkan PIN orang tua untuk mulai menonton.', lalu: function () { dibukaSesi = {}; }, batal: function () { setTimeout(bukaPinMulaiLagi, 50); } });
      }
    }).catch(function () {
      $('.splash-bilah').style.display = 'none';
      $('#splashTeks').textContent = '';
      $('#splashGalat').hidden = false;
      fokus($('[data-k="splash:ulang"]'), true);
    });
  }
  function bukaPinMulaiLagi() {
    // PIN saat dibuka tidak bisa dilewati: dialog muncul lagi.
    bukaPin({ mode: 'cek', judul: 'PIN diperlukan', sub: 'Aplikasi ini dikunci orang tua. Masukkan PIN untuk mulai menonton.', lalu: function () { dibukaSesi = {}; }, batal: function () { setTimeout(bukaPinMulaiLagi, 50); } });
  }

  function siapkan() {
    layarEl = $('#layar'); isiEl = $('#isi'); video = $('#video');
    $$('[data-logo]').forEach(function (el) { el.innerHTML = logoMerek(); });
    isiIkonStatis(doc);
    pasangSetelan();
    jam(); setInterval(jam, 30000);
    daftarkanTombolTizen();

    doc.addEventListener('keydown', tekan, true);
    doc.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-aksi]') : null;
      if (!t) return;
      e.preventDefault();
      if (t.hasAttribute('data-f') && t !== fokusSaatIni) fokus(t, true);
      var f = AKSI[t.getAttribute('data-aksi')];
      if (f) f(t);
    });
    // Penunjuk (Magic Remote / mouse) tetap bisa dipakai, tapi tidak diandalkan.
    doc.addEventListener('mouseover', function (e) {
      var t = e.target.closest ? e.target.closest('[data-f]') : null;
      if (t && t !== fokusSaatIni && cakupan().contains(t)) fokus(t, true);
    });
    // Logo yang gagal dimuat diganti inisial.
    doc.addEventListener('error', function (e) {
      var img = e.target;
      if (img && img.tagName === 'IMG' && img.hasAttribute('data-inisial')) {
        var s = doc.createElement('span'); s.className = 'logo-cadangan'; s.textContent = img.getAttribute('data-inisial');
        if (img.parentNode) img.parentNode.replaceChild(s, img);
      }
    }, true);

    ['playing', 'pause', 'play'].forEach(function (ev) { video.addEventListener(ev, perbaruiJeda); });
    video.addEventListener('playing', function () {
      if (!P.ch) return;
      clearTimeout(P.jaga); status('');
      catatRiwayat(P.ch);
      tampilLapis();
    });
    video.addEventListener('waiting', function () { if (P.ch && $('#pGalat').hidden) status('Memuat siaran…'); });
    video.addEventListener('pause', function () { if (P.ch) tampilLapis(); });

    mulai();
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', siapkan); else siapkan();
})();
