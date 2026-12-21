// @mu-release 1.0.0

/* ══ The code to scan ══════════════════════════════════════
   A sign-in address as a scannable matrix code (ISO/IEC 18004), written
   here so no package is needed (qr-code draws it; device-code-dialog's qr.ts hands the same names on): the address's bytes, the highest
   error correction (H, about 30% of the symbol can be lost and it still
   reads), sizes 1 to 10 (21 to 57 cells a side, up to 119 bytes), the
   eight masks scored as the standard scores them, and the lowest score
   kept. `hole` clears a square in the middle for the bot's face: an odd
   number of cells, so it sits on the symbol's centre, never more than 9%
   of its area. The cells it clears are well inside what level H
   restores. `scanCode` picks the size and the cell for a face of 24.
   A test reads what this writes back, with a reader of its own. */

type Block = readonly [ec: number, n1: number, d1: number, n2: number, d2: number];
// error correction per block, then [blocks, data bytes per block] for each group, level H, sizes 1 to 10
const BLOCKS: readonly Block[] = [
  [17, 1, 9, 0, 0],
  [28, 1, 16, 0, 0],
  [22, 2, 13, 0, 0],
  [16, 4, 9, 0, 0],
  [22, 2, 11, 2, 12],
  [28, 4, 15, 0, 0],
  [26, 4, 13, 1, 14],
  [26, 4, 14, 2, 15],
  [24, 4, 12, 4, 13],
  [28, 6, 15, 2, 16],
];
const blocksOf = (version: number): Block => BLOCKS[version - 1] ?? [0, 0, 0, 0, 0];
// the centres of the small square patterns along each side, sizes 2 to 10 (size 1 has none)
const ALIGN: readonly (readonly number[])[] = [
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
];

// arithmetic in the field of 256, by its logs (the polynomial 0x11d)
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = x;
  LOG[x] = i;
  x <<= 1;
  if (x & 0x100) x ^= 0x11d;
}
for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255] ?? 0;
const mul = (a: number, b: number) => (a && b ? (EXP[(LOG[a] ?? 0) + (LOG[b] ?? 0)] ?? 0) : 0);

// the error-correction bytes of one block: its data divided by the generator of degree n, the remainder
function correction(data: readonly number[], n: number) {
  let gen = [1];
  for (let i = 0; i < n; i++) {
    const next = new Array<number>(gen.length + 1).fill(0);
    gen.forEach((g, j) => {
      next[j] = (next[j] ?? 0) ^ g;
      next[j + 1] = (next[j + 1] ?? 0) ^ mul(g, EXP[i] ?? 0);
    });
    gen = next;
  }
  const rest = new Array<number>(n).fill(0);
  for (const b of data) {
    const f = b ^ (rest.shift() ?? 0);
    rest.push(0);
    for (let i = 0; i < n; i++) rest[i] = (rest[i] ?? 0) ^ mul(gen[i + 1] ?? 0, f);
  }
  return rest;
}

// the bytes in the symbol's order: mode, count, the bytes, the end, padding; split into blocks, each with its
// correction, then read across the blocks
function codewords(bytes: Uint8Array, version: number) {
  const [ec, n1, d1, n2, d2] = blocksOf(version);
  const capacity = n1 * d1 + n2 * d2;
  const bits: number[] = [];
  const put = (v: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((v >>> i) & 1);
  };
  put(0b0100, 4);
  put(bytes.length, version < 10 ? 8 : 16);
  for (const b of bytes) put(b, 8);
  put(0, Math.min(4, capacity * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  for (let pad = 0xec; data.length < capacity; pad ^= 0xec ^ 0x11) data.push(pad);
  const blocks: number[][] = [];
  for (let i = 0, at = 0; i < n1 + n2; i++) {
    const len = i < n1 ? d1 : d2;
    blocks.push(data.slice(at, at + len));
    at += len;
  }
  const out: number[] = [];
  for (let i = 0; i < Math.max(d1, d2); i++) for (const b of blocks) if (i < b.length) out.push(b[i] ?? 0);
  const fixes = blocks.map((b) => correction(b, ec));
  for (let i = 0; i < ec; i++) for (const f of fixes) out.push(f[i] ?? 0);
  return out;
}

// the eight masks: true where a data cell flips
function masked(m: number, x: number, y: number) {
  switch (m) {
    case 0:
      return (x + y) % 2 === 0;
    case 1:
      return y % 2 === 0;
    case 2:
      return x % 3 === 0;
    case 3:
      return (x + y) % 3 === 0;
    case 4:
      return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
    case 5:
      return ((x * y) % 2) + ((x * y) % 3) === 0;
    case 6:
      return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
    default:
      return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
  }
}

// the standard's score for a finished symbol: long runs, 2×2 blocks, finder-like runs, and a dark share far from half
function score(dark: (x: number, y: number) => boolean, size: number) {
  let s = 0;
  const line = (get: (i: number) => boolean) => {
    let run = 1;
    for (let i = 1; i <= size; i++) {
      if (i < size && get(i) === get(i - 1)) run++;
      else {
        if (run >= 5) s += run - 2;
        run = 1;
      }
    }
    for (let i = 0; i + 7 <= size; i++) {
      const p = [1, 0, 1, 1, 1, 0, 1].every((v, k) => get(i + k) === !!v);
      if (!p) continue;
      const light = (from: number) => [0, 1, 2, 3].every((k) => from + k < 0 || from + k >= size || !get(from + k));
      if (light(i - 4) || light(i + 7)) s += 40;
    }
  };
  for (let y = 0; y < size; y++) line((x) => dark(x, y));
  for (let x = 0; x < size; x++) line((y) => dark(x, y));
  let count = 0;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const c = dark(x, y);
      if (c) count++;
      if (x && y && c === dark(x, y - 1) && c === dark(x - 1, y) && c === dark(x - 1, y - 1)) s += 3;
    }
  return s + 10 * Math.floor(Math.abs((count * 100) / (size * size) - 50) / 5);
}

export type QrCode = {
  /** Cells a side, without the quiet zone (4 cells round it, left to the drawing). */
  size: number;
  /** Rows of cells, true where dark. */
  cells: boolean[][];
  /** The cleared middle: its first cell and its cells a side (0 when none was asked). */
  hole: { at: number; side: number };
};

/** The most of the symbol's area the cleared middle may take: level H restores about 30%, so this leaves the rest
 *  for smudges, glare and a camera's angle. */
export const HOLE_MAX = 0.09;

/** `text` as a matrix code at level H, the smallest size that holds it (up to 119 bytes) and is at least `from`
 *  (1 to 10); `hole`, the cells a side to clear in its middle (an even count takes the odd one under it, and it never
 *  takes more than `HOLE_MAX` of the area). Null when the text is too long. */
export function qrCode(text: string, { from = 1, hole = 0 }: { from?: number; hole?: number } = {}): QrCode | null {
  const bytes = new TextEncoder().encode(text);
  let version = 0;
  for (let v = Math.max(1, Math.min(10, Math.floor(from))); v <= 10 && !version; v++) {
    const [, n1, d1, n2, d2] = blocksOf(v);
    if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= (n1 * d1 + n2 * d2) * 8) version = v;
  }
  if (!version) return null;
  const size = 17 + version * 4;
  // one byte a cell, row by row: dark or light, and whether it is a pattern's (never data, never masked)
  const cells = new Uint8Array(size * size);
  const fixed = new Uint8Array(size * size);
  const set = (x: number, y: number, dark: boolean) => {
    cells[y * size + x] = dark ? 1 : 0;
    fixed[y * size + x] = 1;
  };

  // the timing lines, the three finders with their light edge, the alignment squares
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  for (const [cx, cy] of [
    [3, 3],
    [size - 4, 3],
    [3, size - 4],
  ] as const)
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4);
      }
  const at = ALIGN[version - 1] ?? [];
  const last = at.length - 1;
  for (const [i, cy] of at.entries())
    for (const [j, cx] of at.entries()) {
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) continue;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
  // the format's place (written for real once the mask is picked), and the size's own bits from 7 up
  const format = (mask: number) => {
    const data = (0b10 << 3) | mask; // level H
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const bits = ((data << 10) | rem) ^ 0x5412;
    const bit = (i: number) => ((bits >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  format(0);
  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const bits = (version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const dark = ((bits >>> i) & 1) === 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set(a, b, dark);
      set(b, a, dark);
    }
  }

  // the bytes, two columns at a time from the bottom right, up then down, the vertical timing line skipped
  const words = codewords(bytes, version);
  let i = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const up = ((right + 1) & 2) === 0;
    for (let v = 0; v < size; v++)
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const y = up ? size - 1 - v : v;
        if (fixed[y * size + x] || i >= words.length * 8) continue;
        cells[y * size + x] = ((words[i >>> 3] ?? 0) >>> (7 - (i & 7))) & 1;
        i++;
      }
  }

  // each mask tried on the data, the lowest score kept
  const base = cells.slice();
  const apply = (m: number) => {
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const k = y * size + x;
        if (!fixed[k]) cells[k] = (base[k] ?? 0) ^ (masked(m, x, y) ? 1 : 0);
      }
    format(m);
  };
  const dark = (x: number, y: number) => cells[y * size + x] === 1;
  let best = 0;
  let bestScore = Infinity;
  for (let m = 0; m < 8; m++) {
    apply(m);
    const s = score(dark, size);
    if (s < bestScore) {
      bestScore = s;
      best = m;
    }
  }
  apply(best);

  // the cleared middle: an odd side, so it sits on the centre, within HOLE_MAX of the area
  let side = Math.min(Math.floor(hole), Math.floor(Math.sqrt(HOLE_MAX * size * size)));
  if (side % 2 === 0) side--;
  side = Math.max(side, 0);
  const start = (size - side) / 2;
  for (let y = start; y < start + side; y++) for (let x = start; x < start + side; x++) cells[y * size + x] = 0;
  return {
    size,
    cells: Array.from({ length: size }, (_, y) => Array.from({ length: size }, (_, x) => dark(x, y))),
    hole: { at: start, side },
  };
}

/** The largest a symbol is drawn with cells of 4: three times --mu-size-xl (120). Past it, cells of 3. */
const WIDE = 120;
/** The quiet zone round the symbol, in cells: the standard's 4, light, on every side. */
export const QUIET = 4;

export type ScanCode = QrCode & {
  /** The CSS pixels a cell takes: whole, so every edge lands on a device pixel at 1x, 2x and 3x. */
  cell: number;
  /** The share of the symbol's area the face covers (its square over the symbol's). */
  face: number;
};

/** `text` drawn to scan with a face of `face` px in its middle: cells of 4 while the symbol stays within 120, else 3;
 *  the smallest size whose cleared middle (whole cells, at least the face) is within `HOLE_MAX`. Null when the text
 *  is too long. */
export function scanCode(text: string, face = 24): ScanCode | null {
  for (let from = 1; from <= 10; from++) {
    const first = qrCode(text, { from });
    if (!first) return null;
    const cell = first.size * 4 <= WIDE ? 4 : 3;
    let side = Math.ceil(face / cell);
    if (side % 2 === 0) side++;
    if (side * side > HOLE_MAX * first.size * first.size) {
      from = (first.size - 17) / 4; // the next pass tries one size up
      continue;
    }
    const code = qrCode(text, { from, hole: side });
    if (!code) return null;
    return { ...code, cell, face: (face * face) / (code.size * cell) ** 2 };
  }
  return null;
}
