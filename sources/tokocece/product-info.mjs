// Reuse the catalog configuration for both the summary and the specification list.
// Open for extension via registerCategoryFormatter(category, formatter).

function formatComputer({ title, category, first, second, display, color, specs }) {
  const ram = first.replace(' RAM', '');
  specs.RAM = ram;
  specs.Penyimpanan = second;
  if (display && color) {
    specs['Ukuran layar'] = display;
    specs.Warna = color;
    return (
      title +
      ' warna ' +
      color +
      ' memiliki layar ' +
      display +
      ', RAM ' +
      ram +
      ', dan penyimpanan SSD ' +
      second +
      '. Ukurannya ringkas untuk dibawa ke kampus atau tempat kerja.'
    );
  }
  const base =
    category === 'laptop'
      ? title +
        ' bisa menemani kamu bekerja atau belajar di berbagai tempat. Dengan RAM ' +
        ram +
        ', kamu bisa membuka dokumen, menjelajah web, dan mengikuti rapat video dari satu perangkat.'
      : title +
        ' cocok untuk meja kerja dengan ruang terbatas. Padukan dengan monitor, keyboard, dan mouse pilihanmu untuk mengolah dokumen atau mengikuti rapat daring.';
  return base + ' Tersedia ruang penyimpanan ' + second + ' untuk aplikasi dan berkas.';
}

const accessoryUses = {
  'On-ear': 'mendengarkan musik secara pribadi dengan bantalan yang menempel di telinga',
  Speaker: 'memutar musik dari ponsel untuk dinikmati bersama',
  Mouse: 'menggerakkan kursor tanpa kabel melintang di meja',
  Keyboard: 'mengetik dokumen dengan meja kerja yang lebih rapi',
};

function formatAccessory({ title, first, second, specs }) {
  const [device, connection] = first === 'Bluetooth' ? [second, first] : [first, second];
  specs.Jenis = device === 'On-ear' ? 'Headphone on-ear' : device;
  specs.Koneksi = connection;
  const useCase = accessoryUses[device] || 'melengkapi perangkat kerjamu sehari-hari';
  return (
    title +
    ' cocok untuk ' +
    useCase +
    '. ' +
    (connection === 'Bluetooth'
      ? 'Pasangkan dengan perangkat yang mendukung Bluetooth untuk mulai menggunakannya.'
      : 'Periksa kompatibilitas koneksi nirkabel dengan komputer atau laptopmu.')
  );
}

export const categoryFormatters = {
  laptop: formatComputer,
  komputer: formatComputer,
  prosesor({ title, first, second, specs }) {
    specs.Soket = first;
    if (second === 'HEDT') {
      specs.Platform = 'HEDT';
      return (
        title +
        ' ditujukan untuk rakitan desktop kelas atas. Sebelum merakit, cek dukungan prosesor pada motherboard bersoket ' +
        first +
        ' dan versi BIOS yang diperlukan.'
      );
    }
    specs.Grafis = 'Terintegrasi';
    return (
      title +
      ' memiliki grafis terintegrasi untuk penggunaan sehari-hari tanpa kartu grafis terpisah. Pilih motherboard bersoket ' +
      first +
      ' yang mendukung prosesor ini dan memiliki keluaran layar yang sesuai dengan monitormu.'
    );
  },
  'kartu-grafis'({ title, first, second, specs }) {
    specs.VRAM = first;
    specs['Jenis memori'] = second;
    return (
      title +
      ' menyediakan memori grafis ' +
      second +
      ' berkapasitas ' +
      first +
      ' untuk gim dan pengolahan visual. Cek ruang di dalam casing serta konektor daya sebelum memasang kartu grafis ini.'
    );
  },
  monitor({ title, first, second, specs }) {
    const [panel, rate] = second.split(' ');
    specs['Ukuran layar'] = first;
    specs.Panel = panel;
    specs['Refresh rate'] = rate + ' Hz';
    return (
      title +
      ' menggunakan panel ' +
      panel +
      ' berukuran ' +
      first +
      '. Untuk menikmati tampilan ' +
      rate +
      ' Hz, gunakan koneksi layar yang mendukung frekuensi tersebut dan pilih pengaturan yang sesuai di perangkatmu.'
    );
  },
  ram({ title, first, second, specs }) {
    specs.Kapasitas = first;
    specs['Jenis memori'] = second;
    return (
      title +
      ' menambah ruang kerja untuk aplikasi yang berjalan bersamaan. Sebelum membeli modul ' +
      second +
      ' berkapasitas ' +
      first +
      ' ini, periksa jenis slot dan batas kapasitas memori perangkatmu.'
    );
  },
  'ssd-hdd'({ title, first, second, specs }) {
    specs.Kapasitas = first;
    specs.Antarmuka = second;
    return (
      title +
      ' menyediakan ruang ' +
      first +
      ' untuk aplikasi, dokumen, dan koleksi media. Pastikan perangkatmu mendukung penyimpanan ' +
      second +
      ' dan memiliki ruang pemasangan yang sesuai.'
    );
  },
  motherboard({ title, first, second, specs }) {
    specs['Soket prosesor'] = first;
    specs['Jenis RAM'] = second;
    return (
      title +
      ' menjadi dasar rakitan PC dengan prosesor bersoket ' +
      first +
      ' dan RAM ' +
      second +
      '. Cek daftar prosesor yang didukung serta versi BIOS sebelum memilih komponen lainnya.'
    );
  },
  elektronik({ title, first, second, specs }) {
    specs.Layar = first;
    specs.Koneksi = second;
    return (
      title +
      ' memadukan layar ' +
      first +
      ' dan koneksi ' +
      second +
      '. Hubungkan gelang pintar ini dengan ponsel yang kompatibel untuk melihat informasi langsung dari pergelangan tangan.'
    );
  },
  audio: formatAccessory,
  aksesori: formatAccessory,
};

export function registerCategoryFormatter(category, formatter) {
  categoryFormatters[category] = formatter;
}

export function formatVariantLabel(input, context = {}) {
  if (input.name === 'options[ram]') return input.value + ' RAM';
  if (input.name === 'options[color]' && context.display) {
    return context.display + ' · ' + input.value;
  }
  return input.value;
}

export function composeHardwareSpec(form, display = '') {
  const ram = form.elements.namedItem('options[ram]')?.value;
  const storage = form.elements.namedItem('options[storage]')?.value;
  const color = form.elements.namedItem('options[color]')?.value;
  if (!ram || !storage) return null;
  return {
    spec: [ram + ' RAM', storage, display, color].filter(Boolean).join(' · '),
    display,
    color,
  };
}

function formatDefault({ title, spec, specs }) {
  specs.Konfigurasi = spec;
  return title + ' tersedia dalam konfigurasi ' + spec + '.';
}

export function productInfo({ title, brand, category, spec, display, color }) {
  const [first, second] = spec.split(' · ');
  const specs = { Merek: brand, Model: title };
  const formatter = Object.hasOwn(categoryFormatters, category)
    ? categoryFormatters[category]
    : formatDefault;
  const description = formatter({
    title,
    brand,
    category,
    spec,
    first,
    second,
    display,
    color,
    specs,
  });
  return { description, specs };
}
