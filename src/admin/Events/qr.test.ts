import { QR_MAX_BYTES, qrMatrix, qrSvg } from './qr';

/** Verified against the reference \`qrcode\` (Python) module for module, and decoded with OpenCV. */
const GOLDEN_V1 = [
  '111111101111001111111',
  '100000101011001000001',
  '101110100010101011101',
  '101110101111001011101',
  '101110100011001011101',
  '100000100100001000001',
  '111111101010101111111',
  '000000001001000000000',
  '101101110101001001011',
  '001001010101000110111',
  '000100101100010101111',
  '011111010111100110000',
  '010001101000101000000',
  '000000001001110010110',
  '111111101101001111000',
  '100000101011110111101',
  '101110100010000001110',
  '101110101100101100010',
  '101110101011101001000',
  '100000100011111100001',
  '111111101001111010100',
];
const toRows = (m: boolean[][]) => m.map((r) => r.map((b) => (b ? '1' : '0')).join(''));

describe('qr encoder', () => {
  it('matches the reference matrix for a version 1 code', () => {
    const q = qrMatrix('qr-careconnect');
    expect(q.version).toBe(1);
    expect(q.mask).toBe(3);
    expect(toRows(q.modules)).toEqual(GOLDEN_V1);
  });

  it.each([
    ['qr-careconnect', 224],
    ['http://localhost:5173/company/preview/qr-careconnect', 563],
    ['https://gradshark.kfs.edu.eg/company/preview/qr-fair-irrigation', 690],
    ['https://gradshark.kfs.edu.eg/company/preview/qr-t8f3k2m9x1-extra-long-token-1234', 704],
    ['مرحبا', 224],
  ])('is stable for %s (dark module count %i)', (text, dark) => {
    const q = qrMatrix(text);
    expect(q.modules.flat().filter(Boolean)).toHaveLength(dark);
  });

  it('grows the version with the text and keeps finder patterns in three corners', () => {
    const small = qrMatrix('qr-a');
    const big = qrMatrix('https://gradshark.kfs.edu.eg/company/preview/qr-fair-irrigation');
    expect(small.modules).toHaveLength(21);
    expect(big.version).toBeGreaterThan(small.version);
    const n = big.modules.length;
    for (const [r, c] of [
      [0, 0],
      [0, n - 7],
      [n - 7, 0],
    ]) {
      expect(big.modules[r][c]).toBe(true);
      expect(big.modules[r + 3][c + 3]).toBe(true);
      expect(big.modules[r + 1][c + 1]).toBe(false);
    }
  });

  it('refuses text that does not fit instead of drawing a broken code', () => {
    expect(() => qrMatrix('x'.repeat(QR_MAX_BYTES))).not.toThrow();
    expect(() => qrMatrix('x'.repeat(QR_MAX_BYTES + 1))).toThrow(/too long/);
  });

  it('writes an accessible SVG with a quiet zone', () => {
    const svg = qrSvg('qr-careconnect', { title: 'QR code for CareConnect AI' });
    expect(svg).toContain('viewBox="0 0 29 29"'); // 21 modules + 2 × 4 quiet zone
    expect(svg).toContain('role="img"');
    expect(svg).toContain('aria-label="QR code for CareConnect AI"');
    expect(svg).toContain('fill="currentColor"');
    const file = qrSvg('qr-careconnect', { dark: '#000', light: '#fff', size: 256 });
    expect(file).toContain('width="256"');
    expect(file).toContain('<rect');
  });
});
