// Each fixture selects a category template, hero arrangement and related stories.
export const layouts = {
  ssd: ['komponen-pc', 'split', ['rakit', 'laptop', 'keyboard']],
  audio: ['review-produk', 'reverse', ['monitor', 'vr', 'komparasi']],
  komparasi: ['komparasi', 'wide', ['laptop', 'budget', 'titip']],
  keyboard: ['tips-tutorial', 'split', ['ssd', 'inspeksi', 'monitor']],
  laptop: ['panduan-belanja', 'wide', ['komparasi', 'budget', 'titip']],
  monitor: ['elektronik-aksesori', 'reverse', ['keyboard', 'audio', 'rakit']],
  rakit: ['rakit-pc', 'split', ['ssd', 'monitor', 'budget']],
  inspeksi: ['inspeksi-keamanan', 'reverse', ['budget', 'titip', 'komparasi']],
  kirim: ['cerita-toko-cece', 'wide', ['titip', 'inspeksi', 'laptop']],
  vr: ['berita-teknologi', 'wide', ['audio', 'monitor', 'rakit']],
  budget: ['harga-tren', 'split', ['komparasi', 'inspeksi', 'laptop']],
  titip: ['laptop-komputer', 'reverse', ['laptop', 'kirim', 'komparasi']],
};
