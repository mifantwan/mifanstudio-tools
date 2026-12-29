import { escapeHtml } from '../ssr/format.mjs';

// ISO/IEC 18004 Byte-mode QR Code encoder (Versions 1..6, Error Correction Level L, single RS block).
const VERSIONS = [
  null,
  { data: 19, ec: 7, align: [] },
  { data: 34, ec: 10, align: [6, 18] },
  { data: 55, ec: 15, align: [6, 22] },
  { data: 80, ec: 20, align: [6, 26] },
  { data: 108, ec: 26, align: [6, 30] },
  { data: 136, ec: 36, align: [6, 34] },
];

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = x;
  EXP[i + 255] = x;
  LOG[x] = i;
  x = (x << 1) ^ (x & 0x80 ? 0x11d : 0);
}

function gfMul(a, b) {
  return a && b ? EXP[LOG[a] + LOG[b]] : 0;
}

function reedSolomon(data, ecLen) {
  let gen = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array(gen.length + 1).fill(0);
    for (let j = 0; j < gen.length; j++) {
      next[j] ^= gen[j];
      next[j + 1] ^= gfMul(gen[j], EXP[i]);
    }
    gen = next;
  }
  const rem = new Uint8Array(ecLen);
  for (const byte of data) {
    const factor = byte ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecLen - 1] = 0;
    for (let j = 0; j < ecLen; j++) rem[j] ^= gfMul(gen[j + 1], factor);
  }
  return rem;
}

const MASKS = [
  (r, c) => (r + c) % 2 === 0,
  r => r % 2 === 0,
  (_, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

function formatWord(mask) {
  const data = (0b01 << 3) | mask;
  let rem = data << 10;
  for (let bit = 14; bit >= 10; bit--) {
    if (rem & (1 << bit)) rem ^= 0x537 << (bit - 10);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function penalty(grid, size) {
  let score = 0;
  let dark = 0;
  const lineScore = line => {
    let run = 1;
    for (let i = 1; i < size; i++) {
      if (line[i] === line[i - 1]) {
        run++;
        if (run === 5) score += 3;
        else if (run > 5) score += 1;
      } else {
        run = 1;
      }
    }
    for (let i = 0; i <= size - 11; i++) {
      const a =
        line[i] &&
        !line[i + 1] &&
        line[i + 2] &&
        line[i + 3] &&
        line[i + 4] &&
        !line[i + 5] &&
        line[i + 6];
      if (a && !line[i + 7] && !line[i + 8] && !line[i + 9] && !line[i + 10]) score += 40;
      if (
        !line[i] &&
        !line[i + 1] &&
        !line[i + 2] &&
        !line[i + 3] &&
        line[i + 4] &&
        !line[i + 5] &&
        line[i + 6] &&
        line[i + 7] &&
        line[i + 8] &&
        !line[i + 9] &&
        line[i + 10]
      )
        score += 40;
    }
  };
  for (let r = 0; r < size; r++) {
    lineScore(grid[r]);
    const col = new Uint8Array(size);
    for (let c = 0; c < size; c++) {
      col[c] = grid[r][c];
      if (grid[c][r]) dark++;
    }
    lineScore(col);
  }
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = grid[r][c];
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) score += 3;
    }
  }
  const k = Math.floor(Math.abs((dark * 100) / (size * size) - 50) / 5);
  return score + k * 10;
}

export function encodeQrMatrix(text) {
  const bytes = new TextEncoder().encode(text);
  let version = 1;
  while (version < VERSIONS.length && VERSIONS[version].data - 2 < bytes.length) version++;
  if (version >= VERSIONS.length) throw new Error('QR payload exceeds supported version');
  const spec = VERSIONS[version];
  const size = 17 + version * 4;

  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);
  const capacityBits = spec.data * 8;
  pushBits(0, Math.min(4, capacityBits - bits.length));
  while (bits.length % 8) bits.push(0);
  const dataWords = new Uint8Array(spec.data);
  for (let i = 0; i < bits.length / 8; i++) {
    let word = 0;
    for (let b = 0; b < 8; b++) word = (word << 1) | bits[i * 8 + b];
    dataWords[i] = word;
  }
  for (let i = bits.length / 8, pad = 0; i < spec.data; i++, pad ^= 1) {
    dataWords[i] = pad ? 0x11 : 0xec;
  }
  const ecWords = reedSolomon(dataWords, spec.ec);
  const stream = [];
  for (const b of [...dataWords, ...ecWords]) {
    for (let i = 7; i >= 0; i--) stream.push((b >> i) & 1);
  }

  const base = Array.from({ length: size }, () => new Uint8Array(size));
  const used = Array.from({ length: size }, () => new Uint8Array(size));
  const setFn = (r, c, val) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    base[r][c] = val ? 1 : 0;
    used[r][c] = 1;
  };
  const finder = (top, left) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onEdge = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFn(top + dr, left + dc, inOuter && (onEdge || inCore));
      }
    }
  };
  finder(0, 0);
  finder(0, size - 7);
  finder(size - 7, 0);

  for (const r of spec.align) {
    for (const c of spec.align) {
      if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6))
        continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          setFn(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
        }
      }
    }
  }

  for (let i = 8; i < size - 8; i++) {
    if (!used[6][i]) setFn(6, i, i % 2 === 0);
    if (!used[i][6]) setFn(i, 6, i % 2 === 0);
  }
  setFn(4 * version + 9, 8, 1);

  for (let i = 0; i < 9; i++) {
    if (!used[8][i]) setFn(8, i, 0);
    if (!used[i][8]) setFn(i, 8, 0);
  }
  for (let i = 0; i < 8; i++) {
    setFn(8, size - 1 - i, 0);
    if (i < 7) setFn(size - 1 - i, 8, 0);
  }

  let idx = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (const c of [right, right - 1]) {
        if (used[r][c]) continue;
        base[r][c] = idx < stream.length ? stream[idx++] : 0;
      }
    }
    upward = !upward;
  }

  const writeFormat = (grid, mask) => {
    const bits15 = formatWord(mask);
    const bit = i => (bits15 >> i) & 1;
    const topCols = [0, 1, 2, 3, 4, 5, 7, 8];
    for (let k = 0; k < 8; k++) grid[8][topCols[k]] = bit(14 - k);
    const leftRows = [7, 5, 4, 3, 2, 1, 0];
    for (let k = 0; k < 7; k++) grid[leftRows[k]][8] = bit(6 - k);
    for (let k = 0; k < 7; k++) grid[size - 1 - k][8] = bit(14 - k);
    for (let k = 0; k < 8; k++) grid[8][size - 8 + k] = bit(7 - k);
  };

  let bestGrid = null;
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const candidate = base.map((row, r) =>
      row.map((val, c) => (!used[r][c] && MASKS[mask](r, c) ? val ^ 1 : val)),
    );
    writeFormat(candidate, mask);
    const score = penalty(candidate, size);
    if (score < bestScore) {
      bestScore = score;
      bestGrid = candidate;
    }
  }
  return bestGrid;
}

export function renderQrSvg(text, { label = 'Kode QR autentikator dua faktor' } = {}) {
  const matrix = encodeQrMatrix(text);
  const size = matrix.length;
  let path = '';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (matrix[y][x]) path += `M${x} ${y}h1v1h-1z`;
    }
  }
  return `<svg class="tc-install-qr" viewBox="-3 -3 ${size + 6} ${size + 6}" role="img" aria-label="${escapeHtml(label)}" shape-rendering="crispEdges"><path d="${path}"/></svg>`;
}
