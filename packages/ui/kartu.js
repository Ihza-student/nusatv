// Kartu channel yang dipakai sama persis di web, Smart TV, Android, dan desktop.

/**
 * @param {object} channel satu item dari database channel
 * @param {(c: object) => void} onPilih
 * @returns {HTMLLIElement}
 */
export function buatKartu(channel, onPilih) {
  const li = document.createElement("li");
  const b = document.createElement("button");
  b.className = "kartu";
  b.type = "button";
  b.dataset.channel = channel.id;

  if (channel.logo) {
    const img = document.createElement("img");
    img.src = channel.logo;
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    img.addEventListener("error", () => img.remove(), { once: true });
    b.append(img);
  }

  const nama = document.createElement("span");
  nama.className = "nama";
  nama.textContent = channel.nama;

  const meta = document.createElement("span");
  meta.className = "meta";
  const kategori = (channel.kategori || []).join(", ");
  meta.textContent = [channel.negaraNama, kategori].filter(Boolean).join(" · ") || channel.negara;

  b.append(nama, meta);
  b.addEventListener("click", () => onPilih(channel));
  li.append(b);
  return li;
}

/**
 * Gambar ulang daftar channel ke dalam sebuah <ul>.
 * @returns {number} jumlah kartu yang digambar
 */
export function gambarKisi(ul, daftar, onPilih, batas = 300) {
  ul.textContent = "";
  const potong = daftar.slice(0, batas);
  const frag = document.createDocumentFragment();
  for (const c of potong) frag.append(buatKartu(c, onPilih));
  ul.append(frag);
  return potong.length;
}
