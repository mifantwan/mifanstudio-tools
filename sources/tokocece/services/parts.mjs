import { catalogRecords } from '../ssr/catalog-data.mjs';
import { escapeHtml, formatRupiah as money } from '../ssr/format.mjs';

export const assemblyFee = 200000;

const catalogPrice = (title, fallback) =>
  catalogRecords.find(record => record.title === title)?.price ?? fallback;

// Sample configurations share the same AM4 / DDR4 platform with integrated graphics.
const parts = [
  [
    'processor',
    'Prosesor',
    'chip',
    'CPU dengan grafis bawaan',
    [
      ['AMD Ryzen 5 5600G', catalogPrice('AMD Ryzen 5 5600G', 2000000), 65],
      ['AMD Ryzen 7 5700G', 2600000, 65],
      ['AMD Ryzen 5 4600G', 1450000, 65],
    ],
  ],
  [
    'board',
    'Motherboard',
    'motherboard',
    'Papan utama AM4',
    [
      ['A520M', 1050000, 30],
      ['B550M', 1650000, 40],
      ['B550M Wi-Fi', 2100000, 42],
    ],
  ],
  [
    'gpu',
    'Kartu grafis',
    'gpu',
    'Opsional · Grafis bawaan tersedia',
    [
      ['GeForce RTX 4060', 5150000, 115],
      ['Radeon RX 6600', 3200000, 132],
      ['GeForce RTX 3050', 2750000, 70],
    ],
    true,
  ],
  [
    'ram',
    'Memori RAM',
    'ram',
    'Memori kerja DDR4',
    [
      ['DDR4 16 GB', 650000, 6],
      ['DDR4 32 GB', 1200000, 10],
      ['DDR4 64 GB', 2350000, 16],
    ],
  ],
  [
    'ssd',
    'SSD NVMe',
    'disk',
    'Penyimpanan utama',
    [
      ['NVMe 512 GB', 700000, 5],
      ['NVMe 1 TB', 1250000, 7],
      ['NVMe 2 TB', 2100000, 9],
    ],
  ],
  [
    'sata',
    'Storage SATA',
    'disk',
    'Opsional · Ruang ekstra',
    [
      ['HDD 2 TB', 995000, 8],
      ['SSD SATA 1 TB', 1100000, 4],
    ],
    true,
  ],
  [
    'case',
    'Casing',
    'desktop',
    'Rumah komponen',
    [
      ['Mini tower', 450000, 0],
      ['Mid tower', 800000, 0],
      ['Mid tower mesh', 925000, 0],
    ],
  ],
  [
    'cooler',
    'Pendingin CPU',
    'fan',
    'Kontrol suhu prosesor',
    [
      ['Pendingin bawaan', 0, 3],
      ['Air cooler', 350000, 6],
      ['Dual tower', 675000, 8],
    ],
  ],
  [
    'psu',
    'Power supply',
    'power',
    'Pasokan listrik',
    [
      ['450 W Bronze', 550000, 0],
      ['650 W Bronze', 950000, 0],
      ['750 W Gold', 1450000, 0],
    ],
  ],
  [
    'fans',
    'Kipas tambahan',
    'fan',
    'Opsional · Sirkulasi udara',
    [
      ['2 × 120 mm', 180000, 6],
      ['3 × 120 mm RGB', 310000, 9],
    ],
    true,
  ],
];
const guidance = {
  processor:
    'Semua pilihan di sini punya grafis bawaan. Untuk kerja harian, kamu bisa melewati kartu grafis.',
  board: 'Cocokkan soket dengan prosesor. Pilihan di sini memakai AM4 dan memori DDR4.',
  gpu: 'Untuk gim atau rendering, cek juga kebutuhan daya dan ruang di dalam casing.',
  ram: 'Bandingkan kapasitas untuk aplikasi yang biasa kamu buka bersamaan.',
  ssd: 'Sisakan ruang untuk sistem operasi, aplikasi, dan file kerja.',
  sata: 'Butuh ruang tambahan? Bandingkan kapasitas HDD dengan kecepatan SSD.',
  case: 'Cek ukuran motherboard, panjang kartu grafis, dan tinggi pendingin.',
  cooler:
    'Pendingin bawaan sudah termasuk dalam harga CPU. Cek ruang casing sebelum memilih pendingin lain.',
  psu: 'Cek rekomendasi daya dan konektor kartu grafis. Angka watt di sini adalah kapasitas power supply.',
  fans: 'Cek jumlah dudukan kipas dan ukuran yang didukung casing.',
};
const thumbnail = '<span class="tc-pc-thumbnail" aria-hidden="true"></span>';
const builds = [
  ['Kerja harian', 'Dokumen &amp; kelas online', 'laptop', [0, 0, null, 0, 0, null, 0, 0, 0, null]],
  ['Kreatif hemat', 'Desain &amp; edit foto', 'monitor', [1, 1, null, 1, 1, null, 1, 1, 1, null]],
  ['Studio kreatif', 'Video &amp; rendering 3D', 'gpu', [1, 1, 0, 1, 1, null, 1, 1, 1, null]],
];
const icon = name => `<img src="../../assets/images/icons/${name}.svg" alt="">`;
const button = '<button type="button"';
export function builderOptions() {
  return `<div class="tc-pc-presets">${builds
    .map(([title, hint, img, indices]) => {
      const total = indices.reduce((sum, index, i) => sum + (parts[i][4][index]?.[1] || 0), 0);
      return `${button} data-build="${indices.join(',')}" aria-pressed="false">${icon(img)}<strong>${title}</strong><small>${hint}</small><b>${money(total + assemblyFee)}</b></button>`;
    })
    .join('')}</div>
  <section class="tc-pc-panel">
    <div class="tc-pc-line"><h2>Rakitan kamu</h2><span data-count></span></div>
    ${parts
      .map(
        ([
          id,
          title,
          img,
          hint,
          ,
          optional,
        ]) => `<div class="tc-pc-row" data-row="${id}" data-name="${escapeHtml(title)}"${optional ? '' : ' data-core'}>
      ${button} data-open="${id}"><span class="tc-pc-thumbnail" aria-hidden="true">${icon(img)}</span><span><strong>${escapeHtml(title)}</strong><small data-hint="${escapeHtml(hint)}">${escapeHtml(hint)}</small></span><b></b><span class="tc-pc-pick">Pilih</span></button>
      ${button} data-remove hidden aria-label="Hapus ${escapeHtml(title)}">×</button>
    </div>`,
      )
      .join('')}
  </section>
  <template data-options>${parts
    .map(
      ([id, , , , options]) => `<section data-id="${id}" data-guide="${guidance[id]}">
    ${options
      .map(
        ([
          name,
          cost,
          watts,
        ]) => `${button} data-cost="${cost}" data-watts="${watts}" data-model="${name}">
      ${thumbnail}<span><strong>${name}</strong><small>${watts ? watts + ' W · ' : ''}${cost ? money(cost) : 'Termasuk CPU'}</small></span><b></b><span class="tc-pc-pick">Pilih</span></button>`,
      )
      .join('')}
  </section>`,
    )
    .join('')}</template>
  <template data-categories>${parts.map(([id, title]) => `${button} data-open="${id}">${title}</button>`).join('')}</template>`;
}

// Illustrative monitor options sorted by screen size and price ascending.
const monitors = [
  ['19″ HD', 850000],
  ['22″ Full HD', 1150000],
  ['24″ Full HD', 1500000],
  ['24″ FHD 100 Hz', 1750000],
  ['24″ FHD 180 Hz', 2200000],
  ['25″ FHD 240 Hz', 3500000],
  ['27″ Full HD', 2150000],
  ['27″ QHD', 3200000],
  ['27″ QHD 165 Hz', 4100000],
  ['27″ 4K UHD', 4950000],
  ['29″ UltraWide', 3750000],
  ['32″ QHD', 4650000],
  ['32″ 4K UHD', 6300000],
  ['34″ UltraWide', 7250000],
  ['49″ Dual QHD', 14900000],
];

export function monitorOptions() {
  return monitors
    .map(
      ([name, price]) => `<label>
    <input type="radio" name="Monitor" value="${price}">
    ${thumbnail}
    <strong>${name}</strong><small>+ ${money(price)}</small>
  </label>`,
    )
    .join('');
}
