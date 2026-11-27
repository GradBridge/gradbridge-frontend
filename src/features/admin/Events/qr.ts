/**
 * Small QR Code encoder (ISO/IEC 18004): byte mode, error-correction level M, versions 1–6
 * (up to 106 bytes), which is enough for an event preview link. Written here because the project may not
 * add dependencies without a reason; it is checked against a reference encoder in qr.test.ts.
 */

interface Spec {
  /** Data codewords per block, error-correction codewords per block, number of blocks. */
  data: number;
  ec: number;
  blocks: number;
}
const SPEC: Record<number, Spec> = {
  1: { data: 16, ec: 10, blocks: 1 },
  2: { data: 28, ec: 16, blocks: 1 },
  3: { data: 44, ec: 26, blocks: 1 },
  4: { data: 32, ec: 18, blocks: 2 },
  5: { data: 43, ec: 24, blocks: 2 },
  6: { data: 27, ec: 16, blocks: 4 },
};
const ALIGN: Record<number, number[]> = {
  1: [],
  2: [6, 18],
  3: [6, 22],
  4: [6, 26],
  5: [6, 30],
  6: [6, 34],
};
export const QR_MAX_BYTES = 106;

// ---------- Reed–Solomon over GF(256), polynomial 0x11D ----------
const EXP = new Array<number>(512);
const LOG = new Array<number>(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
})();
const mul = (a: number, b: number) => (a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]]);

function generator(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array<number>(poly.length + 1).fill(0);
    poly.forEach((c, j) => {
      next[j] ^= c;
      next[j + 1] ^= mul(c, EXP[i]);
    });
    poly = next;
  }
  return poly;
}
function remainder(data: number[], ecLen: number): number[] {
  const gen = generator(ecLen);
  const out = new Array<number>(ecLen).fill(0);
  for (const b of data) {
    const factor = b ^ out[0];
    out.shift();
    out.push(0);
    for (let i = 0; i < ecLen; i++) out[i] ^= mul(gen[i + 1], factor);
  }
  return out;
}

// ---------- Bit stream ----------
function codewordsFor(bytes: number[], version: number): number[] {
  const { data, ec, blocks } = SPEC[version];
  const capacity = data * blocks;
  const bits: number[] = [];
  const push = (value: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  push(0b0100, 4); // byte mode
  push(bytes.length, 8); // character count (8 bits for versions 1–9)
  bytes.forEach((b) => push(b, 8));
  push(0, Math.min(4, capacity * 8 - bits.length)); // terminator
  while (bits.length % 8) bits.push(0);
  const cw: number[] = [];
  for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let pad = 0xec; cw.length < capacity; pad ^= 0xec ^ 0x11) cw.push(pad);

  const dataBlocks = Array.from({ length: blocks }, (_, i) => cw.slice(i * data, (i + 1) * data));
  const ecBlocks = dataBlocks.map((b) => remainder(b, ec));
  const out: number[] = [];
  for (let i = 0; i < data; i++) dataBlocks.forEach((b) => out.push(b[i]));
  for (let i = 0; i < ec; i++) ecBlocks.forEach((b) => out.push(b[i]));
  return out;
}

// ---------- Matrix ----------
const MASKS: Array<(x: number, y: number) => boolean> = [
  (x, y) => (x + y) % 2 === 0,
  (_x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

function penalty(m: boolean[][]): number {
  const n = m.length;
  let score = 0;
  // N1: runs of five or more equal modules, rows and columns
  for (let a = 0; a < n; a++) {
    for (const horizontal of [true, false]) {
      let run = 1;
      for (let b = 1; b <= n; b++) {
        const same = b < n && (horizontal ? m[a][b] === m[a][b - 1] : m[b][a] === m[b - 1][a]);
        if (same) run++;
        else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
    }
  }
  // N2: 2×2 blocks of one colour
  for (let y = 0; y < n - 1; y++)
    for (let x = 0; x < n - 1; x++)
      if (m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1])
        score += 3;
  // N3: patterns that look like a finder (1:1:3:1:1 with four light modules on a side)
  const A = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
  const B = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
  for (let a = 0; a < n; a++)
    for (let b = 0; b <= n - 11; b++)
      for (const p of [A, B]) {
        if (p.every((v, i) => (m[a][b + i] ? 1 : 0) === v)) score += 40;
        if (p.every((v, i) => (m[b + i][a] ? 1 : 0) === v)) score += 40;
      }
  // N4: balance of dark and light
  const dark = m.reduce((s, row) => s + row.filter(Boolean).length, 0);
  const total = n * n;
  score += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
  return score;
}

export interface QrMatrix {
  version: number;
  mask: number;
  /** `modules[row][column]`, true = dark. Does not include the quiet zone. */
  modules: boolean[][];
}

/** Encode `text` (UTF-8) as a QR code. `mask` forces a mask pattern (for tests); by default the best one is used. */
export function qrMatrix(text: string, opts: { mask?: number } = {}): QrMatrix {
  const bytes = Array.from(new TextEncoder().encode(text));
  const version = [1, 2, 3, 4, 5, 6].find((v) => bytes.length <= SPEC[v].data * SPEC[v].blocks - 2);
  if (!version)
    throw new Error(`QR text is too long (${bytes.length} bytes, maximum ${QR_MAX_BYTES}).`);
  const size = 17 + 4 * version;
  const mod: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const fn: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const set = (x: number, y: number, dark: boolean) => {
    mod[y][x] = dark;
    fn[y][x] = true;
  };

  // Function patterns
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  const finder = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || y < 0 || x >= size || y >= size) continue;
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        set(x, y, dist !== 2 && dist !== 4);
      }
  };
  finder(3, 3);
  finder(size - 4, 3);
  finder(3, size - 4);
  const pos = ALIGN[version];
  pos.forEach((cy, i) =>
    pos.forEach((cx, j) => {
      const onFinder =
        (i === 0 && j === 0) ||
        (i === 0 && j === pos.length - 1) ||
        (i === pos.length - 1 && j === 0);
      if (onFinder) return;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++)
          set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }),
  );
  const drawFormat = (mask: number) => {
    const data = (0b00 << 3) | mask; // error-correction level M = 00
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const bits = ((data << 10) | rem) ^ 0x5412;
    const bit = (i: number) => ((bits >>> i) & 1) !== 0;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true); // the always-dark module
  };
  drawFormat(0); // reserve the area; redrawn with the chosen mask below

  // Data
  const cw = codewordsFor(bytes, version);
  let bitIndex = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++)
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (!fn[y][x] && bitIndex < cw.length * 8) {
          mod[y][x] = ((cw[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1) !== 0;
          bitIndex++;
        }
      }
  }

  const applied = (mask: number) => {
    const copy = mod.map((r) => r.slice());
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) if (!fn[y][x] && MASKS[mask](x, y)) copy[y][x] = !copy[y][x];
    return copy;
  };
  let best = opts.mask ?? 0;
  if (opts.mask === undefined) {
    let bestScore = Infinity;
    for (let m = 0; m < 8; m++) {
      drawFormat(m);
      const s = penalty(applied(m));
      if (s < bestScore) {
        bestScore = s;
        best = m;
      }
    }
  }
  drawFormat(best);
  return { version, mask: best, modules: applied(best) };
}

export interface QrSvgOptions {
  /** Quiet zone in modules (the standard asks for 4). */
  border?: number;
  /** `null` uses `currentColor` and no background, so the page theme decides. */
  dark?: string | null;
  light?: string | null;
  /** Accessible name for the SVG. */
  title?: string;
  /** Set a fixed pixel size (for downloads); leave unset to scale with the container. */
  size?: number;
}

/** Path data (one `M…h1v1h-1z` per dark module, quiet zone included) and the side length in modules. */
export function qrPath(modules: boolean[][], border = 4): { d: string; size: number } {
  const cells: string[] = [];
  modules.forEach((row, y) =>
    row.forEach((dark, x) => {
      if (dark) cells.push(`M${x + border},${y + border}h1v1h-1z`);
    }),
  );
  return { d: cells.join(''), size: modules.length + border * 2 };
}

/** One `<svg>` string, for downloads. */
export function qrSvg(text: string, opts: QrSvgOptions = {}): string {
  const { d, size: n } = qrPath(qrMatrix(text).modules, opts.border ?? 4);
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const size = opts.size ? ` width="${opts.size}" height="${opts.size}"` : '';
  const label = opts.title ? ` role="img" aria-label="${esc(opts.title)}"` : ' aria-hidden="true"';
  const bg = opts.light ? `<rect width="${n}" height="${n}" fill="${opts.light}"/>` : '';
  const fill = opts.dark === undefined || opts.dark === null ? 'currentColor' : opts.dark;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}"${size}${label} shape-rendering="crispEdges">` +
    `${opts.title ? `<title>${esc(opts.title)}</title>` : ''}${bg}<path d="${d}" fill="${fill}"/></svg>`
  );
}
