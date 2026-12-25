/**
 * ISO/IEC 18004 QR & HCC2D structural tables for Versions 1–40.
 * Shared across HCC2D4 (2 bits/module), HCC2D8 (3 bits/module), and standard QR (1 bit/module).
 */

export type EccLevel = 'L' | 'M' | 'Q' | 'H';

export interface EcBlockSpec {
  ecPerBlock: number;
  groups: ReadonlyArray<{ count: number; dataCodewords: number }>;
}

/**
 * Format information ECC level bit mapping (ISO/IEC 18004 Table 12):
 * 01 = L, 00 = M, 11 = Q, 10 = H
 */
export const FORMAT_ECC_BITS: Readonly<Record<number, EccLevel>> = {
  0b01: 'L',
  0b00: 'M',
  0b11: 'Q',
  0b10: 'H',
};

export const FORMAT_MASK = 0b101010000010010;
export const FORMAT_GENERATOR = 0b10100110111;
export const VERSION_GENERATOR = 0b1111100100101;

/**
 * Alignment pattern center coordinates for Versions 1–40 (ISO/IEC 18004 Table E.1).
 */
export const ALIGNMENT_CENTERS: ReadonlyArray<ReadonlyArray<number>> = [
  [],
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
  [6, 30, 54],
  [6, 32, 58],
  [6, 34, 62],
  [6, 26, 46, 66],
  [6, 26, 48, 70],
  [6, 26, 50, 74],
  [6, 30, 54, 78],
  [6, 30, 56, 82],
  [6, 30, 58, 86],
  [6, 34, 62, 90],
  [6, 28, 50, 72, 94],
  [6, 26, 50, 74, 98],
  [6, 30, 54, 78, 102],
  [6, 28, 54, 80, 106],
  [6, 32, 58, 84, 110],
  [6, 30, 58, 86, 114],
  [6, 34, 62, 90, 118],
  [6, 26, 50, 74, 98, 122],
  [6, 30, 54, 78, 102, 126],
  [6, 26, 52, 78, 104, 130],
  [6, 30, 56, 82, 108, 134],
  [6, 34, 60, 86, 112, 138],
  [6, 30, 58, 86, 114, 142],
  [6, 34, 62, 90, 118, 146],
  [6, 30, 54, 78, 102, 126, 150],
  [6, 24, 50, 76, 102, 128, 154],
  [6, 28, 54, 80, 106, 132, 158],
  [6, 32, 58, 84, 110, 136, 162],
  [6, 26, 54, 82, 110, 138, 166],
  [6, 30, 58, 86, 114, 142, 170],
];

/**
 * Compact EC block specification: [ecPerBlock, g1Count, g1Data, (g2Count, g2Data)?]
 * Indexed by version (1..40) and ECC level.
 */
type CompactSpec = readonly [number, number, number] | readonly [number, number, number, number, number];

const EC_TABLE_RAW: Readonly<Record<EccLevel, ReadonlyArray<CompactSpec>>> = {
  L: [
    [0, 0, 0],
    [7, 1, 19],
    [10, 1, 34],
    [15, 1, 55],
    [20, 1, 80],
    [26, 1, 108],
    [18, 2, 68],
    [20, 2, 78],
    [24, 2, 97],
    [30, 2, 116],
    [18, 2, 68, 2, 69],
    [20, 4, 81],
    [24, 2, 92, 2, 93],
    [26, 4, 107],
    [30, 3, 115, 1, 116],
    [22, 5, 87, 1, 88],
    [24, 5, 98, 1, 99],
    [28, 1, 107, 5, 108],
    [30, 5, 120, 1, 121],
    [28, 3, 113, 4, 114],
    [28, 3, 107, 5, 108],
    [28, 4, 116, 4, 117],
    [28, 2, 111, 7, 112],
    [30, 4, 121, 5, 122],
    [30, 6, 117, 4, 118],
    [26, 8, 106, 4, 107],
    [28, 10, 114, 2, 115],
    [30, 8, 122, 4, 123],
    [30, 3, 117, 10, 118],
    [30, 7, 116, 7, 117],
    [30, 5, 115, 10, 116],
    [30, 13, 115, 3, 116],
    [30, 17, 115],
    [30, 17, 115, 1, 116],
    [30, 13, 115, 6, 116],
    [30, 12, 121, 7, 122],
    [30, 6, 121, 14, 122],
    [30, 17, 122, 4, 123],
    [30, 4, 122, 18, 123],
    [30, 20, 117, 4, 118],
    [30, 19, 118, 6, 119],
  ],
  M: [
    [0, 0, 0],
    [10, 1, 16],
    [16, 1, 28],
    [26, 1, 44],
    [18, 2, 32],
    [24, 2, 43],
    [16, 4, 27],
    [18, 4, 31],
    [22, 2, 38, 2, 39],
    [22, 3, 36, 2, 37],
    [26, 4, 43, 1, 44],
    [30, 1, 50, 4, 51],
    [22, 6, 36, 2, 37],
    [22, 8, 37, 1, 38],
    [24, 4, 40, 5, 41],
    [24, 5, 41, 5, 42],
    [28, 7, 45, 3, 46],
    [28, 10, 46, 1, 47],
    [26, 9, 43, 4, 44],
    [26, 3, 44, 11, 45],
    [26, 3, 41, 13, 42],
    [26, 17, 42],
    [28, 17, 46],
    [28, 4, 47, 14, 48],
    [28, 6, 45, 14, 46],
    [28, 8, 47, 13, 48],
    [28, 19, 46, 4, 47],
    [28, 22, 45, 3, 46],
    [28, 3, 45, 23, 46],
    [28, 21, 45, 7, 46],
    [28, 19, 47, 10, 48],
    [28, 2, 46, 29, 47],
    [28, 10, 46, 23, 47],
    [28, 14, 46, 21, 47],
    [28, 14, 46, 23, 47],
    [28, 12, 47, 26, 48],
    [28, 6, 47, 34, 48],
    [28, 29, 46, 14, 47],
    [28, 13, 46, 32, 47],
    [28, 40, 47, 7, 48],
    [28, 18, 47, 31, 48],
  ],
  Q: [
    [0, 0, 0],
    [13, 1, 13],
    [22, 1, 22],
    [18, 2, 17],
    [26, 2, 24],
    [18, 2, 15, 2, 16],
    [24, 4, 19],
    [18, 2, 14, 4, 15],
    [22, 4, 18, 2, 19],
    [20, 4, 16, 4, 17],
    [24, 6, 19, 2, 20],
    [28, 4, 22, 4, 23],
    [26, 4, 20, 6, 21],
    [24, 8, 20, 4, 21],
    [20, 11, 16, 5, 17],
    [30, 5, 24, 7, 25],
    [24, 15, 19, 2, 20],
    [28, 1, 22, 15, 23],
    [28, 17, 22, 1, 23],
    [26, 17, 21, 4, 22],
    [30, 15, 24, 5, 25],
    [28, 17, 22, 6, 23],
    [30, 7, 24, 16, 25],
    [30, 11, 24, 14, 25],
    [30, 11, 24, 16, 25],
    [30, 7, 24, 22, 25],
    [28, 28, 22, 6, 23],
    [30, 8, 23, 26, 24],
    [30, 4, 24, 31, 25],
    [30, 1, 23, 37, 24],
    [30, 15, 24, 25, 25],
    [30, 42, 24, 1, 25],
    [30, 10, 24, 35, 25],
    [30, 29, 24, 19, 25],
    [30, 44, 24, 7, 25],
    [30, 39, 24, 14, 25],
    [30, 46, 24, 10, 25],
    [30, 49, 24, 10, 25],
    [30, 48, 24, 14, 25],
    [30, 43, 24, 22, 25],
    [30, 34, 24, 34, 25],
  ],
  H: [
    [0, 0, 0],
    [17, 1, 9],
    [28, 1, 16],
    [22, 2, 13],
    [16, 4, 9],
    [22, 2, 11, 2, 12],
    [28, 4, 15],
    [26, 4, 13, 1, 14],
    [26, 4, 14, 2, 15],
    [24, 4, 12, 4, 13],
    [28, 6, 15, 2, 16],
    [24, 3, 12, 8, 13],
    [28, 7, 14, 4, 15],
    [22, 12, 11, 4, 12],
    [24, 11, 12, 5, 13],
    [24, 11, 12, 7, 13],
    [30, 3, 15, 13, 16],
    [28, 2, 14, 17, 15],
    [28, 2, 14, 19, 15],
    [26, 9, 13, 16, 14],
    [28, 15, 15, 10, 16],
    [30, 19, 16, 6, 17],
    [24, 34, 13],
    [30, 16, 15, 14, 16],
    [30, 30, 16, 2, 17],
    [30, 22, 15, 13, 16],
    [30, 33, 16, 4, 17],
    [30, 12, 15, 28, 16],
    [30, 11, 15, 31, 16],
    [30, 19, 15, 26, 16],
    [30, 23, 15, 25, 16],
    [30, 23, 15, 28, 16],
    [30, 19, 15, 35, 16],
    [30, 11, 15, 46, 16],
    [30, 59, 16, 1, 17],
    [30, 22, 15, 41, 16],
    [30, 2, 15, 64, 16],
    [30, 24, 15, 46, 16],
    [30, 42, 15, 32, 16],
    [30, 10, 15, 67, 16],
    [30, 20, 15, 61, 16],
  ],
};

export function getEcBlockSpec(version: number, ecc: EccLevel): EcBlockSpec {
  const row = EC_TABLE_RAW[ecc][version];
  if (!row || row[0] === 0) {
    throw new Error(`Invalid QR version ${version} or ECC level ${ecc}`);
  }
  const groups: Array<{ count: number; dataCodewords: number }> = [
    { count: row[1], dataCodewords: row[2] },
  ];
  if (row.length === 5) {
    groups.push({ count: row[3], dataCodewords: row[4] });
  }
  return { ecPerBlock: row[0], groups };
}

export function getTotalQrCodewords(version: number): number {
  const spec = getEcBlockSpec(version, 'M');
  let total = 0;
  for (const g of spec.groups) {
    total += g.count * (g.dataCodewords + spec.ecPerBlock);
  }
  return total;
}

export function encodeFormatBits(data5: number): number {
  let rem = data5 << 10;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) {
      rem ^= FORMAT_GENERATOR << (i - 10);
    }
  }
  return ((data5 << 10) | rem) ^ FORMAT_MASK;
}

export interface DecodedFormatInfo {
  ecc: EccLevel;
  mask: number;
  rawBits: number;
  hammingDistance: number;
  copyIndex: 1 | 2;
}

function popcount15(n: number): number {
  let c = 0;
  let v = n & 0x7fff;
  while (v) {
    c += v & 1;
    v >>= 1;
  }
  return c;
}

/**
 * Decodes the 15-bit QR format information with BCH(15,5) error correction (up to 3 bit errors).
 */
export function decodeFormatInfo(bits1: number, bits2: number): DecodedFormatInfo | null {
  let best: DecodedFormatInfo | null = null;
  for (let d = 0; d < 32; d++) {
    const candidate = encodeFormatBits(d);
    const d1 = popcount15(candidate ^ bits1);
    const d2 = popcount15(candidate ^ bits2);
    const minDist = Math.min(d1, d2);
    if (minDist <= 3 && (!best || minDist < best.hammingDistance)) {
      const ecc = FORMAT_ECC_BITS[(d >> 3) & 0b11];
      best = {
        ecc,
        mask: d & 0b111,
        rawBits: d1 <= d2 ? bits1 : bits2,
        hammingDistance: minDist,
        copyIndex: d1 <= d2 ? 1 : 2,
      };
    }
  }
  return best;
}

/**
 * Standard ISO/IEC 18004 data mask predicate.
 */
export function getMaskBit(mask: number, row: number, col: number): 0 | 1 {
  let active = false;
  switch (mask) {
    case 0:
      active = (row + col) % 2 === 0;
      break;
    case 1:
      active = row % 2 === 0;
      break;
    case 2:
      active = col % 3 === 0;
      break;
    case 3:
      active = (row + col) % 3 === 0;
      break;
    case 4:
      active = (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
      break;
    case 5:
      active = ((row * col) % 2) + ((row * col) % 3) === 0;
      break;
    case 6:
      active = (((row * col) % 2) + ((row * col) % 3)) % 2 === 0;
      break;
    case 7:
      active = (((row + col) % 2) + ((row * col) % 3)) % 2 === 0;
      break;
    default:
      active = false;
  }
  return active ? 1 : 0;
}

/**
 * Builds a boolean matrix marking all QR function patterns (finders, separators, format,
 * version, timing, alignment, and dark module) in the inner N×N matrix.
 */
export function buildFunctionMask(version: number): boolean[][] {
  const n = 4 * version + 17;
  const mask: boolean[][] = Array.from({ length: n }, () => Array<boolean>(n).fill(false));

  // Finder patterns + separators + format info areas
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      mask[r][c] = true;
    }
  }
  for (let r = 0; r < 9; r++) {
    for (let c = n - 8; c < n; c++) {
      mask[r][c] = true;
    }
  }
  for (let r = n - 8; r < n; r++) {
    for (let c = 0; c < 9; c++) {
      mask[r][c] = true;
    }
  }

  // Timing patterns
  for (let i = 0; i < n; i++) {
    mask[6][i] = true;
    mask[i][6] = true;
  }

  // Alignment patterns
  const centers = ALIGNMENT_CENTERS[version] ?? [];
  for (const r0 of centers) {
    for (const c0 of centers) {
      // Skip alignment positions overlapping finder patterns
      if ((r0 < 9 && c0 < 9) || (r0 < 9 && c0 >= n - 8) || (r0 >= n - 8 && c0 < 9)) {
        continue;
      }
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          mask[r0 + dr][c0 + dc] = true;
        }
      }
    }
  }

  // Version info blocks (Version >= 7)
  if (version >= 7) {
    for (let r = 0; r < 6; r++) {
      for (let c = n - 11; c < n - 8; c++) {
        mask[r][c] = true;
      }
    }
    for (let r = n - 11; r < n - 8; r++) {
      for (let c = 0; c < 6; c++) {
        mask[r][c] = true;
      }
    }
  }

  // Dark module
  mask[4 * version + 9][8] = true;

  return mask;
}

/**
 * Generates the standard QR zigzag data module coordinates for the inner N×N matrix.
 */
export function getDataCoords(version: number, funcMask?: boolean[][]): Array<[number, number]> {
  const n = 4 * version + 17;
  const mask = funcMask ?? buildFunctionMask(version);
  const coords: Array<[number, number]> = [];
  let upward = true;

  for (let c = n - 1; c > 0; c -= 2) {
    if (c === 6) c = 5;
    for (let i = 0; i < n; i++) {
      const r = upward ? n - 1 - i : i;
      for (let dx = 0; dx < 2; dx++) {
        const cc = c - dx;
        if (!mask[r][cc]) {
          coords.push([r, cc]);
        }
      }
    }
    upward = !upward;
  }
  return coords;
}

export const FORMAT_COORDS_1: ReadonlyArray<readonly [number, number]> = [
  [8, 0],
  [8, 1],
  [8, 2],
  [8, 3],
  [8, 4],
  [8, 5],
  [8, 7],
  [8, 8],
  [7, 8],
  [5, 8],
  [4, 8],
  [3, 8],
  [2, 8],
  [1, 8],
  [0, 8],
];

export function getFormatCoords2(n: number): ReadonlyArray<readonly [number, number]> {
  return [
    [n - 1, 8],
    [n - 2, 8],
    [n - 3, 8],
    [n - 4, 8],
    [n - 5, 8],
    [n - 6, 8],
    [n - 7, 8],
    [8, n - 8],
    [8, n - 7],
    [8, n - 6],
    [8, n - 5],
    [8, n - 4],
    [8, n - 3],
    [8, n - 2],
    [8, n - 1],
  ];
}
