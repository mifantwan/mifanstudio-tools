const related = {
  laptop: ['aksesori', 'monitor', 'audio'],
  komputer: ['monitor', 'aksesori', 'ram'],
  prosesor: ['motherboard', 'ram', 'kartu-grafis'],
  motherboard: ['prosesor', 'ram', 'ssd-hdd'],
  'kartu-grafis': ['monitor', 'prosesor', 'ram'],
  ram: ['ssd-hdd', 'motherboard', 'prosesor'],
  'ssd-hdd': ['ram', 'motherboard', 'komputer'],
  monitor: ['komputer', 'aksesori', 'kartu-grafis'],
  audio: ['elektronik', 'aksesori', 'laptop'],
  elektronik: ['audio', 'aksesori', 'laptop'],
  aksesori: ['audio', 'monitor', 'laptop'],
};

// Illustrative feedback for the local wireframe.
const comments = {
  laptop:
    'Saya pakai untuk rapat video sambil membuka dokumen. Suara lawan bicara tetap jelas dan berpindah aplikasi terasa lancar.',
  komputer:
    'Ukurannya pas untuk meja kerja saya yang sempit. Masih ada ruang untuk monitor dan buku catatan.',
  prosesor:
    'Saya sempat ragu soal versi BIOS. Setelah dibantu cek seri motherboard, proses pemasangannya lancar.',
  motherboard:
    'Posisi slot memori mudah dijangkau saat merakit. RAM langsung terbaca saat PC dinyalakan.',
  'kartu-grafis':
    'Sebelum pesan, saya ukur ruang di casing. Kartunya pas dan masih ada ruang untuk kabel daya.',
  ram: 'Setelah dipasang, kapasitas memori langsung terbaca. Sekarang bisa membuka lebih banyak tab saat bekerja.',
  'ssd-hdd':
    'Kapasitasnya cukup untuk menyimpan koleksi foto dan video keluarga. Pemindahan berkas berjalan lancar.',
  monitor:
    'Teks terlihat jelas saat saya membuka dua dokumen berdampingan. Ukurannya pas untuk meja kerja.',
  audio: 'Mudah dipasangkan dengan ponsel. Suara percakapan di podcast terdengar jelas.',
  elektronik: 'Layar mudah dibaca saat jalan pagi. Menghubungkannya ke ponsel juga cepat.',
  aksesori: 'Meja jadi lebih rapi tanpa tambahan kabel. Saya pakai setiap hari untuk bekerja.',
};

export function renderProductExtras(page, item, products) {
  const library = page.querySelector('[data-card-library]');
  const grid = page.querySelector('[data-picks]');
  if (library && grid) {
    const categories = [item.category, ...(related[item.category] || [])];
    const rank = product => {
      const index = categories.indexOf(product.category);
      return index < 0 ? categories.length : index;
    };
    const picks = products
      .filter(product => product.slug !== item.slug)
      .sort((a, b) => rank(a) - rank(b))
      .slice(0, 6);
    const cards = library.content.children;
    grid.replaceChildren(...picks.map(product => cards[products.indexOf(product)].cloneNode(true)));
  }

  const reviews = page.querySelector('[data-product-reviews]');
  if (reviews) {
    reviews.querySelector('[data-score]').textContent = item.rating || '4,7 (6 ulasan)';
    reviews.querySelector('[data-review-title]').textContent = item.title;
    reviews.querySelector('[data-comment]').textContent =
      comments[item.category] || 'Produk sesuai dengan yang saya pesan.';
  }
}

export default function initProductExtras(root = document) {
  const controller = new AbortController();
  root.addEventListener(
    'tc:product-ready',
    event => {
      const page = event.target.closest?.('.tc-detail') || root.querySelector('.tc-detail');
      if (page && event.detail?.item && event.detail?.products) {
        renderProductExtras(page, event.detail.item, event.detail.products);
      }
    },
    { signal: controller.signal },
  );
  return () => controller.abort();
}
