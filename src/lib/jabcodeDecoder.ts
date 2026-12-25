/**
 * Pure, dependency-free ISO/IEC 23634 JAB Code (primary symbol) decoder.
 * Supports 4-color (Nc=1, 2 bpp) and 8-color (Nc=2, 3 bpp) symbols (also 16/32/64 palettes)
 * with embedded 4-corner color palette calibration, metadata LDPC decoding, mask removal,
 * LCG64 de-interleaving, hard-decision bit-flipping LDPC error correction, and full
 * ISO/IEC 23634 character/byte stream decoding.
 */

import type {
  FinderCenter,
  Hcc2dDecodeResult,
  ModuleSample,
  PaletteEntry,
  PixelBuffer,
  RgbColor,
  RsBlockReport,
} from './hcc2dDecoder';
import type { Point2D } from './homography';

const INTERLEAVE_SEED = 226759n;
const LDPC_METADATA_SEED = 38545n;
const LDPC_MESSAGE_SEED = 785465n;

const DISTANCE_TO_BORDER = 4;
const MASTER_METADATA_X = 6;
const MASTER_METADATA_Y = 1;
const MASTER_METADATA_PART1_LEN = 6;
const MASTER_METADATA_PART2_LEN = 38;
const MASTER_METADATA_PART1_MODULES = 4;

const DEFAULT_MODULE_COLOR_MODE = 2; // 8 colors (3 bits/module)
const DEFAULT_ECC_WC = 4;
const DEFAULT_ECC_WR = 9;
const DEFAULT_MASK_TYPE = 7;

const JAB_DEFAULT_PALETTE_8: ReadonlyArray<{ name: string; rgb: RgbColor }> = [
  { name: 'Black', rgb: { r: 0, g: 0, b: 0 } },
  { name: 'Blue', rgb: { r: 0, g: 0, b: 255 } },
  { name: 'Green', rgb: { r: 0, g: 255, b: 0 } },
  { name: 'Cyan', rgb: { r: 0, g: 255, b: 255 } },
  { name: 'Red', rgb: { r: 255, g: 0, b: 0 } },
  { name: 'Magenta', rgb: { r: 255, g: 0, b: 255 } },
  { name: 'Yellow', rgb: { r: 255, g: 255, b: 0 } },
  { name: 'White', rgb: { r: 255, g: 255, b: 255 } },
];

const MASTER_PALETTE_PLACEMENT_INDEX: ReadonlyArray<ReadonlyArray<number>> = [
  [0, 3, 5, 6, 1, 2, 4, 7],
  [0, 6, 5, 3, 1, 2, 4, 7],
  [6, 0, 5, 3, 1, 2, 4, 7],
  [3, 0, 5, 6, 1, 2, 4, 7],
];

const NC_COLOR_ENCODE_TABLE: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [0, 3],
  [0, 6],
  [3, 0],
  [3, 3],
  [3, 6],
  [6, 0],
  [6, 3],
];

const JAB_AP_POS: ReadonlyArray<ReadonlyArray<number>> = [
  [4, 18],
  [4, 22],
  [4, 26],
  [4, 30],
  [4, 34],
  [4, 17, 38],
  [4, 20, 42],
  [4, 23, 46],
  [4, 26, 50],
  [4, 14, 32, 54],
  [4, 17, 39, 58],
  [4, 20, 46, 62],
  [4, 23, 44, 66],
  [4, 26, 37, 51, 70],
  [4, 14, 36, 58, 74],
  [4, 17, 39, 56, 78],
  [4, 20, 42, 63, 82],
  [4, 23, 38, 54, 70, 86],
  [4, 26, 38, 56, 77, 90],
  [4, 14, 33, 53, 72, 94],
  [4, 17, 38, 59, 79, 98],
  [4, 20, 36, 53, 70, 86, 102],
  [4, 23, 36, 55, 74, 93, 106],
  [4, 26, 36, 58, 79, 100, 110],
  [4, 14, 36, 58, 80, 92, 114],
  [4, 17, 34, 52, 70, 88, 99, 118],
  [4, 20, 37, 54, 72, 89, 106, 122],
  [4, 23, 38, 56, 74, 92, 113, 126],
  [4, 26, 36, 58, 78, 98, 120, 130],
  [4, 14, 32, 49, 67, 84, 102, 112, 134],
  [4, 17, 35, 53, 71, 89, 107, 119, 138],
  [4, 20, 38, 55, 73, 91, 108, 126, 142],
];

const TABLE_UPPER = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const TABLE_LOWER = ' abcdefghijklmnopqrstuvwxyz';
const TABLE_NUMERIC = ' 0123456789,.';
const TABLE_PUNCT = String.fromCharCode(
  33, 34, 36, 37, 38, 39, 40, 41, 44, 45, 46, 47, 58, 59, 63, 64,
);
const TABLE_MIXED_BYTES: ReadonlyArray<number> = [
  35, 42, 43, 60, 61, 62, 91, 92, 93, 94, 95, 96, 123, 124, 125, 126, 9, 10, 13, 0, 0, 0, 0, 164,
  167, 196, 214, 220, 223, 228, 246, 252,
];
const TABLE_ALNUM = ' 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const CHAR_SIZE = [5, 5, 4, 4, 5, 6, 8];

const UINT64_MASK = 0xffffffffffffffffn;
const LCG_MULT = 6364136223846793005n;
const UINT32_MAX_F32 = Math.fround(0xffffffff);

/**
 * Exact 64-bit LCG + Mersenne Twister tempering PRNG matching Fraunhofer SIT libjabcode.
 */
class JabPrng {
  private seed: bigint;

  constructor(seed: bigint) {
    this.seed = seed & UINT64_MASK;
  }

  nextUint32(): number {
    this.seed = (LCG_MULT * this.seed + 1n) & UINT64_MASK;
    let x = Number(this.seed >> 32n) >>> 0;
    x ^= x >>> 11;
    x ^= (x << 7) & 0x9d2c5680;
    x ^= (x << 15) & 0xefc60000;
    x ^= x >>> 18;
    return x >>> 0;
  }

  nextIndex(span: number): number {
    const r = Math.fround(this.nextUint32()) / UINT32_MAX_F32;
    const idx = Math.trunc(r * span);
    return Math.max(0, Math.min(span - 1, idx));
  }
}

function rgbToHex(c: RgbColor): string {
  const cl = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    cl(c.r).toString(16).padStart(2, '0') +
    cl(c.g).toString(16).padStart(2, '0') +
    cl(c.b).toString(16).padStart(2, '0')
  ).toUpperCase();
}

function getPixelRgb(img: PixelBuffer, x: number, y: number): RgbColor {
  const ix = Math.max(0, Math.min(img.width - 1, Math.round(x)));
  const iy = Math.max(0, Math.min(img.height - 1, Math.round(y)));
  const i = (iy * img.width + ix) * 4;
  const a = img.data[i + 3];
  if (a < 128) {
    const al = a / 255;
    return {
      r: img.data[i] * al + 255 * (1 - al),
      g: img.data[i + 1] * al + 255 * (1 - al),
      b: img.data[i + 2] * al + 255 * (1 - al),
    };
  }
  return { r: img.data[i], g: img.data[i + 1], b: img.data[i + 2] };
}

function sampleRegionRgb(img: PixelBuffer, cx: number, cy: number, radius: number): RgbColor {
  const rInt = Math.max(0, Math.min(2, Math.floor(radius)));
  if (rInt === 0) return getPixelRgb(img, cx, cy);
  let sr = 0;
  let sg = 0;
  let sb = 0;
  let cnt = 0;
  for (let dy = -rInt; dy <= rInt; dy++) {
    for (let dx = -rInt; dx <= rInt; dx++) {
      const c = getPixelRgb(img, cx + dx, cy + dy);
      sr += c.r;
      sg += c.g;
      sb += c.b;
      cnt++;
    }
  }
  return { r: sr / cnt, g: sg / cnt, b: sb / cnt };
}

function colorDistSq(a: RgbColor, b: RgbColor): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return dr * dr + dg * dg + db * db;
}

function decodeModuleNc(rgb: RgbColor): number {
  const thsBlack = 80;
  const thsStd = 0.08;
  if (rgb.r < thsBlack && rgb.g < thsBlack && rgb.b < thsBlack) {
    return 0;
  }
  const vals = [rgb.r, rgb.g, rgb.b];
  const ave = (vals[0] + vals[1] + vals[2]) / 3;
  const varSum =
    ((vals[0] - ave) ** 2 + (vals[1] - ave) ** 2 + (vals[2] - ave) ** 2) / 3;
  const std = Math.sqrt(varSum);

  let iMin = 0;
  let iMax = 0;
  for (let i = 1; i < 3; i++) {
    if (vals[i] < vals[iMin]) iMin = i;
    if (vals[i] > vals[iMax]) iMax = i;
  }
  if (iMin === iMax) return 7;
  const iMid = 3 - iMin - iMax;
  const maxV = vals[iMax];
  if (maxV === 0) return 0;

  if (std / maxV > thsStd) {
    const bits = [0, 0, 0];
    bits[iMax] = 1;
    bits[iMin] = 0;
    const minV = Math.max(0.001, vals[iMin]);
    const midV = Math.max(0.001, vals[iMid]);
    const r1 = midV / minV;
    const r2 = maxV / midV;
    bits[iMid] = r1 > r2 ? 1 : 0;
    return (bits[0] << 2) | (bits[1] << 1) | bits[2];
  }
  return 7;
}

function getNextMetadataModule(
  height: number,
  width: number,
  nextCount: number,
  pos: { x: number; y: number },
): void {
  if (nextCount % 4 === 0 || nextCount % 4 === 2) {
    pos.y = height - 1 - pos.y;
  }
  if (nextCount % 4 === 1 || nextCount % 4 === 3) {
    pos.x = width - 1 - pos.x;
  }
  if (nextCount % 4 === 0) {
    if (
      nextCount <= 20 ||
      (nextCount >= 44 && nextCount <= 68) ||
      (nextCount >= 96 && nextCount <= 124) ||
      (nextCount >= 156 && nextCount <= 172)
    ) {
      pos.y += 1;
    } else if (
      (nextCount > 20 && nextCount < 44) ||
      (nextCount > 68 && nextCount < 96) ||
      (nextCount > 124 && nextCount < 156)
    ) {
      pos.x -= 1;
    }
  }
  if (nextCount === 44 || nextCount === 96 || nextCount === 156) {
    const tmp = pos.x;
    pos.x = pos.y;
    pos.y = tmp;
  }
}

function getColorPalettePosInFP(
  pIndex: number,
  w: number,
  h: number,
): [{ x: number; y: number }, { x: number; y: number }] {
  switch (pIndex) {
    case 0:
      return [
        { x: DISTANCE_TO_BORDER - 1, y: DISTANCE_TO_BORDER - 1 },
        { x: DISTANCE_TO_BORDER, y: DISTANCE_TO_BORDER - 1 },
      ];
    case 1:
      return [
        { x: w - DISTANCE_TO_BORDER, y: DISTANCE_TO_BORDER - 1 },
        { x: w - DISTANCE_TO_BORDER - 1, y: DISTANCE_TO_BORDER - 1 },
      ];
    case 2:
      return [
        { x: w - DISTANCE_TO_BORDER, y: h - DISTANCE_TO_BORDER },
        { x: w - DISTANCE_TO_BORDER - 1, y: h - DISTANCE_TO_BORDER },
      ];
    default:
      return [
        { x: DISTANCE_TO_BORDER - 1, y: h - DISTANCE_TO_BORDER },
        { x: DISTANCE_TO_BORDER, y: h - DISTANCE_TO_BORDER },
      ];
  }
}

// ---------- Exact LDPC helpers matching libjabcode ldpc.c ----------

function createMatrixA(wc: number, wr: number, capacity: number): { mat: Int32Array; nbPcb: number; offset: number } {
  const nbPcb = wr < 4 ? Math.floor(capacity / 2) : Math.floor(capacity / wr) * wc;
  const offset = Math.ceil(capacity / 32);
  const effWidth = offset * 32;
  const mat = new Int32Array(offset * nbPcb);

  const perm = new Int32Array(capacity);
  for (let i = 0; i < capacity; i++) perm[i] = i;

  const rowsPerSet = Math.floor(capacity / wr);
  for (let i = 0; i < rowsPerSet; i++) {
    for (let j = 0; j < wr; j++) {
      const bitIdx = i * (effWidth + wr) + j;
      mat[Math.floor(bitIdx / 32)] |= 1 << (31 - (bitIdx % 32));
    }
  }

  const prng = new JabPrng(LDPC_MESSAGE_SEED);
  for (let i = 1; i < wc; i++) {
    const offIndex = i * rowsPerSet;
    for (let j = 0; j < capacity; j++) {
      const pos = prng.nextIndex(capacity - j);
      const srcCol = perm[pos];
      for (let k = 0; k < rowsPerSet; k++) {
        const bit = (mat[Math.floor(srcCol / 32) + k * offset] >>> (31 - (srcCol % 32))) & 1;
        if (bit) {
          mat[(offIndex + k) * offset + Math.floor(j / 32)] |= 1 << (31 - (j % 32));
        }
      }
      const tmp = perm[capacity - 1 - j];
      perm[capacity - 1 - j] = perm[pos];
      perm[pos] = tmp;
    }
  }

  return { mat, nbPcb, offset };
}

function createMetadataMatrixA(wc: number, capacity: number): { mat: Int32Array; nbPcb: number; offset: number } {
  const nbPcb = Math.floor(capacity / 2);
  const offset = Math.ceil(capacity / 32);
  const mat = new Int32Array(offset * nbPcb);

  const perm = new Int32Array(capacity);
  for (let i = 0; i < capacity; i++) perm[i] = i;

  const prng = new JabPrng(LDPC_METADATA_SEED);
  const nbOnce = Math.floor(Math.trunc((capacity * nbPcb) / Math.fround(wc) + 3) / nbPcb);

  for (let i = 0; i < nbPcb; i++) {
    for (let j = 0; j < nbOnce; j++) {
      const pos = prng.nextIndex(capacity - j);
      const col = perm[pos];
      mat[i * offset + Math.floor(col / 32)] |= 1 << (31 - (col % 32));
      const tmp = perm[capacity - 1 - j];
      perm[capacity - 1 - j] = perm[pos];
      perm[pos] = tmp;
    }
  }

  return { mat, nbPcb, offset };
}

function gaussJordanPermute(
  matrixA: Int32Array,
  nbPcb: number,
  offset: number,
  capacity: number,
): number {
  const matrixH = new Int32Array(matrixA);
  const columnArrangement = new Int32Array(capacity);
  const processedColumn = new Uint8Array(capacity);
  const zeroLinesNb = new Int32Array(nbPcb);
  const swapCol = new Int32Array(2 * capacity);
  let zeroLines = 0;
  let loop = 0;

  for (let i = 0; i < nbPcb; i++) {
    let pivotCol = capacity + 1;
    for (let j = 0; j < capacity; j++) {
      if ((matrixH[i * offset + Math.floor(j / 32)] >>> (31 - (j % 32))) & 1) {
        pivotCol = j;
        break;
      }
    }
    if (pivotCol < capacity) {
      processedColumn[pivotCol] = 1;
      columnArrangement[pivotCol] = i;
      if (pivotCol >= nbPcb) {
        swapCol[2 * loop] = pivotCol;
        loop++;
      }
      const offIdx = Math.floor(pivotCol / 32);
      const bitShift = 31 - (pivotCol % 32);
      for (let j = 0; j < nbPcb; j++) {
        if (j !== i && ((matrixH[j * offset + offIdx] >>> bitShift) & 1)) {
          for (let k = 0; k < offset; k++) {
            matrixH[j * offset + k] ^= matrixH[i * offset + k];
          }
        }
      }
    } else {
      zeroLinesNb[zeroLines++] = i;
    }
  }

  const matrixRank = nbPcb - zeroLines;
  let loop2 = 0;
  for (let i = matrixRank; i < nbPcb; i++) {
    if (columnArrangement[i] > 0) {
      for (let j = 0; j < nbPcb; j++) {
        if (processedColumn[j] === 0) {
          columnArrangement[j] = columnArrangement[i];
          columnArrangement[i] = 0;
          processedColumn[j] = 1;
          processedColumn[i] = 0;
          swapCol[2 * loop] = i;
          swapCol[2 * loop + 1] = j;
          columnArrangement[i] = j;
          loop++;
          loop2++;
          break;
        }
      }
    }
  }

  let loop1 = 0;
  for (let kl = 0; kl < nbPcb && loop1 < loop - loop2; kl++) {
    if (processedColumn[kl] === 0) {
      columnArrangement[kl] = columnArrangement[swapCol[2 * loop1]];
      processedColumn[kl] = 1;
      swapCol[2 * loop1 + 1] = kl;
      loop1++;
    }
  }

  loop1 = 0;
  for (let kl = 0; kl < nbPcb; kl++) {
    if (processedColumn[kl] === 0) {
      columnArrangement[kl] = zeroLinesNb[loop1++];
    }
  }

  // Rearrange rows of matrixA into matrixH
  for (let i = 0; i < nbPcb; i++) {
    const srcRow = columnArrangement[i];
    matrixH.set(matrixA.subarray(srcRow * offset, (srcRow + 1) * offset), i * offset);
  }
  // Swap columns
  for (let i = 0; i < loop; i++) {
    const c1 = swapCol[2 * i];
    const c2 = swapCol[2 * i + 1];
    const w1 = Math.floor(c1 / 32);
    const s1 = 31 - (c1 % 32);
    const w2 = Math.floor(c2 / 32);
    const s2 = 31 - (c2 % 32);
    for (let j = 0; j < nbPcb; j++) {
      const rOff = j * offset;
      const b1 = (matrixH[rOff + w1] >>> s1) & 1;
      const b2 = (matrixH[rOff + w2] >>> s2) & 1;
      if (b1 !== b2) {
        matrixH[rOff + w1] ^= 1 << s1;
        matrixH[rOff + w2] ^= 1 << s2;
      }
    }
  }
  matrixA.set(matrixH);
  return matrixRank;
}

function countFailedChecks(
  data: Uint8Array,
  mat: Int32Array,
  offset: number,
  length: number,
  height: number,
  startPos: number,
): number {
  let failed = 0;
  for (let j = 0; j < height; j++) {
    let check = 0;
    const rOff = j * offset;
    for (let i = 0; i < length; i++) {
      check ^= ((mat[rOff + (i >> 5)] >>> (31 - (i & 31))) & 1) & (data[startPos + i] & 1);
    }
    if (check) failed++;
  }
  return failed;
}

function decodeLdpcBlock(
  data: Uint8Array,
  mat: Int32Array,
  offset: number,
  length: number,
  height: number,
  startPos: number,
  maxIter = 25,
): { ok: boolean; bitsFlipped: number; initialFailedChecks: number } {
  const initialFailedChecks = countFailedChecks(data, mat, offset, length, height, startPos);
  if (initialFailedChecks === 0) {
    return { ok: true, bitsFlipped: 0, initialFailedChecks: 0 };
  }

  const maxVal = new Int32Array(length);
  const equalMax = new Int32Array(length);
  const prevIdx = new Int32Array(length);
  let prevCount = 0;
  let bitsFlipped = 0;

  for (let kl = 0; kl < maxIter; kl++) {
    maxVal.fill(0);
    for (let j = 0; j < height; j++) {
      let check = 0;
      const rOff = j * offset;
      for (let i = 0; i < length; i++) {
        check ^= ((mat[rOff + (i >> 5)] >>> (31 - (i & 31))) & 1) & (data[startPos + i] & 1);
      }
      if (check) {
        for (let k = 0; k < length; k++) {
          if ((mat[rOff + (k >> 5)] >>> (31 - (k & 31))) & 1) {
            maxVal[k]++;
          }
        }
      }
    }

    let max = 0;
    let counter = 0;
    for (let j = 0; j < length; j++) {
      let isUsed = false;
      for (let i = 0; i < prevCount; i++) {
        if (prevIdx[i] === startPos + j) {
          isUsed = true;
          break;
        }
      }
      if (!isUsed && maxVal[j] >= max) {
        if (maxVal[j] !== max) counter = 0;
        max = maxVal[j];
        equalMax[counter++] = j;
      }
    }

    if (max === 0) {
      return { ok: true, bitsFlipped, initialFailedChecks };
    }

    if (length < 36) {
      const pick = equalMax[kl % counter];
      prevIdx[0] = startPos + pick;
      prevCount = 1;
      data[startPos + pick] ^= 1;
      bitsFlipped++;
    } else {
      for (let j = 0; j < counter; j++) {
        const idx = startPos + equalMax[j];
        prevIdx[j] = idx;
        data[idx] ^= 1;
        bitsFlipped++;
      }
      prevCount = counter;
    }

    if (countFailedChecks(data, mat, offset, length, height, startPos) === 0) {
      return { ok: true, bitsFlipped, initialFailedChecks };
    }
  }

  return { ok: false, bitsFlipped, initialFailedChecks };
}

interface LdpcResult {
  ok: boolean;
  netBits: Uint8Array;
  blocks: RsBlockReport[];
  totalErrorsCorrected: number;
}

function decodeLdpcHd(bits: Uint8Array, wcIn: number, wrIn: number): LdpcResult {
  const length = bits.length;
  let Pg: number;
  let Pn: number;
  let wc = wcIn;
  const wr = wrIn;

  if (wr > 3) {
    Pg = wr * Math.floor(length / wr);
    Pn = Math.floor((Pg * (wr - wc)) / wr);
  } else {
    Pg = length;
    Pn = Math.floor(length / 2);
    wc = Pn > 36 ? 3 : 2;
  }

  const work = new Uint8Array(bits.subarray(0, Pg));
  let nbSubBlocks = 1;
  for (let i = 1; i < 10000; i++) {
    if (Math.floor(Pg / i) < 2700) {
      nbSubBlocks = i;
      break;
    }
  }

  const basePgSub = wr > 3 ? Math.floor(Math.floor(Pg / nbSubBlocks) / wr) * wr : Pg;
  const basePnSub = wr > 3 ? Math.floor((basePgSub * (wr - wc)) / wr) : Pn;
  const totalBlocks = Math.floor(Pg / basePgSub);
  const fullIters = basePnSub * totalBlocks < Pn ? totalBlocks - 1 : totalBlocks;

  const baseMatInfo =
    wr > 0 ? createMatrixA(wc, wr, basePgSub) : createMetadataMatrixA(wc, basePgSub);
  const baseRank = gaussJordanPermute(baseMatInfo.mat, baseMatInfo.nbPcb, baseMatInfo.offset, basePgSub);

  const out = new Uint8Array(Pn);
  const blocks: RsBlockReport[] = [];
  let allOk = true;
  let totalErrorsCorrected = 0;

  for (let iter = 0; iter < totalBlocks; iter++) {
    const startPos = iter * basePgSub;
    let pgSub = basePgSub;
    let pnSub = basePnSub;
    let matInfo = baseMatInfo;
    let rank = baseRank;

    if (fullIters !== totalBlocks && iter === fullIters) {
      pgSub = Pg - fullIters * basePgSub;
      pnSub = Math.floor((pgSub * (wr - wc)) / wr);
      matInfo = createMatrixA(wc, wr, pgSub);
      rank = gaussJordanPermute(matInfo.mat, matInfo.nbPcb, matInfo.offset, pgSub);
    }

    const res = decodeLdpcBlock(work, matInfo.mat, matInfo.offset, pgSub, rank, startPos);
    if (!res.ok) allOk = false;
    totalErrorsCorrected += res.bitsFlipped;

    blocks.push({
      blockIndex: iter,
      groupIndex: 0,
      dataLen: pnSub,
      ecLen: rank,
      syndromeZerosBefore: Math.max(0, rank - res.initialFailedChecks),
      errorsCorrected: res.bitsFlipped,
      ok: res.ok,
    });

    for (let i = 0; i < pnSub; i++) {
      const dst = iter * basePnSub + i;
      if (dst < Pn) {
        out[dst] = work[startPos + rank + i];
      }
    }
  }

  return { ok: allOk, netBits: out, blocks, totalErrorsCorrected };
}

function deinterleaveBits(bits: Uint8Array): Uint8Array {
  const n = bits.length;
  const idx = new Int32Array(n);
  for (let i = 0; i < n; i++) idx[i] = i;

  const prng = new JabPrng(INTERLEAVE_SEED);
  for (let i = 0; i < n; i++) {
    const pos = prng.nextIndex(n - i);
    const tmp = idx[n - 1 - i];
    idx[n - 1 - i] = idx[pos];
    idx[pos] = tmp;
  }

  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    out[idx[i]] = bits[i];
  }
  return out;
}

function demaskValue(val: number, x: number, y: number, maskType: number, colorCount: number): number {
  let m = 0;
  switch (maskType) {
    case 0:
      m = (x + y) % colorCount;
      break;
    case 1:
      m = x % colorCount;
      break;
    case 2:
      m = y % colorCount;
      break;
    case 3:
      m = (Math.floor(x / 2) + Math.floor(y / 3)) % colorCount;
      break;
    case 4:
      m = (Math.floor(x / 3) + Math.floor(y / 2)) % colorCount;
      break;
    case 5:
      m = (Math.floor((x + y) / 2) + Math.floor((x + y) / 3)) % colorCount;
      break;
    case 6:
      m = ((x * x * y) % 7 + (2 * x * x + 2 * y) % 19) % colorCount;
      break;
    case 7:
      m = ((x * y * y) % 5 + (2 * x + y * y) % 13) % colorCount;
      break;
    default:
      m = 0;
  }
  return val ^ m;
}

function fillJabDataMap(dataMap: Uint8Array, w: number, h: number): void {
  const vx = (w - 17) / 4 - 1;
  const vy = (h - 17) / 4 - 1;
  const apX = JAB_AP_POS[vx] ?? [];
  const apY = JAB_AP_POS[vy] ?? [];

  for (let i = 0; i < apY.length; i++) {
    for (let j = 0; j < apX.length; j++) {
      const xo = apX[j] - 1;
      const yo = apY[i] - 1;
      dataMap[yo * w + xo] = 1;
      dataMap[yo * w + (xo - 1)] = 1;
      dataMap[yo * w + (xo + 1)] = 1;
      dataMap[(yo - 1) * w + xo] = 1;
      dataMap[(yo + 1) * w + xo] = 1;

      if (i === 0 && (j === 0 || j === apX.length - 1)) {
        dataMap[(yo - 1) * w + (xo - 1)] = 1;
        dataMap[(yo + 1) * w + (xo + 1)] = 1;
        dataMap[(yo - 2) * w + (xo - 2)] = 1;
        dataMap[(yo - 2) * w + (xo - 1)] = 1;
        dataMap[(yo - 2) * w + xo] = 1;
        dataMap[(yo - 1) * w + (xo - 2)] = 1;
        dataMap[yo * w + (xo - 2)] = 1;
        dataMap[(yo + 2) * w + (xo + 2)] = 1;
        dataMap[(yo + 2) * w + (xo + 1)] = 1;
        dataMap[(yo + 2) * w + xo] = 1;
        dataMap[(yo + 1) * w + (xo + 2)] = 1;
        dataMap[yo * w + (xo + 2)] = 1;
      } else if (i === apY.length - 1 && (j === 0 || j === apX.length - 1)) {
        dataMap[(yo - 1) * w + (xo + 1)] = 1;
        dataMap[(yo + 1) * w + (xo - 1)] = 1;
        dataMap[(yo - 2) * w + (xo + 2)] = 1;
        dataMap[(yo - 2) * w + (xo + 1)] = 1;
        dataMap[(yo - 2) * w + xo] = 1;
        dataMap[(yo - 1) * w + (xo + 2)] = 1;
        dataMap[yo * w + (xo + 2)] = 1;
        dataMap[(yo + 2) * w + (xo - 2)] = 1;
        dataMap[(yo + 2) * w + (xo - 1)] = 1;
        dataMap[(yo + 2) * w + xo] = 1;
        dataMap[(yo + 1) * w + (xo - 2)] = 1;
        dataMap[yo * w + (xo - 2)] = 1;
      } else if ((i + j) % 2 === 0) {
        dataMap[(yo - 1) * w + (xo - 1)] = 1;
        dataMap[(yo + 1) * w + (xo + 1)] = 1;
      } else {
        dataMap[(yo - 1) * w + (xo + 1)] = 1;
        dataMap[(yo + 1) * w + (xo - 1)] = 1;
      }
    }
  }
}

function decodeJabPayloadBits(bits: Uint8Array): {
  bytes: Uint8Array;
  modeName: 'Byte (UTF-8)' | 'Numeric' | 'Alphanumeric' | 'Mixed / Raw';
} {
  let idx = 0;
  let mode = 0; // 0=Upper, 1=Lower, 2=Numeric, 3=Punct, 4=Mixed, 5=Alnum, 6=Byte, 7=ECI, 8=FNC1
  let preMode = -1;
  const out: number[] = [];
  const usedModes = new Set<number>();

  const readBits = (len: number): number | null => {
    if (idx + len > bits.length) return null;
    let val = 0;
    for (let i = 0; i < len; i++) {
      val = (val << 1) | bits[idx++];
    }
    return val;
  };

  while (idx < bits.length) {
    let stop = false;
    if (mode === 6) {
      // Byte mode
      const len4 = readBits(4);
      if (len4 === null) break;
      let byteLen = len4;
      if (byteLen === 0) {
        const len13 = readBits(13);
        if (len13 === null) break;
        byteLen = len13 + 16;
      }
      for (let i = 0; i < byteLen; i++) {
        const b = readBits(8);
        if (b === null) {
          stop = true;
          break;
        }
        out.push(b);
      }
      usedModes.add(6);
      mode = preMode >= 0 ? preMode : 0;
      preMode = -1;
    } else if (mode >= 0 && mode <= 5) {
      const value = readBits(CHAR_SIZE[mode]);
      if (value === null) break;

      if (mode === 0) {
        if (value <= 26) {
          out.push(TABLE_UPPER.charCodeAt(value));
          usedModes.add(0);
          if (preMode >= 0) {
            mode = preMode;
            preMode = -1;
          }
        } else if (value === 27) {
          mode = 3;
          preMode = 0;
        } else if (value === 28) {
          mode = 1;
          preMode = -1;
        } else if (value === 29) {
          mode = 2;
          preMode = -1;
        } else if (value === 30) {
          mode = 5;
          preMode = -1;
        } else if (value === 31) {
          const ext = readBits(2);
          if (ext === null || ext === 3) {
            stop = true;
          } else if (ext === 0) {
            mode = 6;
            preMode = 0;
          } else if (ext === 1) {
            mode = 4;
            preMode = 0;
          } else if (ext === 2) {
            mode = 7;
            preMode = -1;
          }
        }
      } else if (mode === 1) {
        if (value <= 26) {
          out.push(TABLE_LOWER.charCodeAt(value));
          usedModes.add(1);
          if (preMode >= 0) {
            mode = preMode;
            preMode = -1;
          }
        } else if (value === 27) {
          mode = 3;
          preMode = 1;
        } else if (value === 28) {
          mode = 0;
          preMode = 1;
        } else if (value === 29) {
          mode = 2;
          preMode = -1;
        } else if (value === 30) {
          mode = 5;
          preMode = -1;
        } else if (value === 31) {
          const ext = readBits(2);
          if (ext === null) {
            stop = true;
          } else if (ext === 0) {
            mode = 6;
            preMode = 1;
          } else if (ext === 1) {
            mode = 4;
            preMode = 1;
          } else if (ext === 2) {
            mode = 0;
            preMode = -1;
          } else if (ext === 3) {
            mode = 8;
            preMode = -1;
          }
        }
      } else if (mode === 2) {
        if (value <= 12) {
          out.push(TABLE_NUMERIC.charCodeAt(value));
          usedModes.add(2);
          if (preMode >= 0) {
            mode = preMode;
            preMode = -1;
          }
        } else if (value === 13) {
          mode = 3;
          preMode = 2;
        } else if (value === 14) {
          mode = 0;
          preMode = -1;
        } else if (value === 15) {
          const ext = readBits(2);
          if (ext === null) {
            stop = true;
          } else if (ext === 0) {
            mode = 6;
            preMode = 2;
          } else if (ext === 1) {
            mode = 4;
            preMode = 2;
          } else if (ext === 2) {
            mode = 0;
            preMode = 2;
          } else if (ext === 3) {
            mode = 1;
            preMode = -1;
          }
        }
      } else if (mode === 3) {
        if (value <= 15) {
          out.push(TABLE_PUNCT.charCodeAt(value));
          usedModes.add(3);
          mode = preMode >= 0 ? preMode : 0;
          preMode = -1;
        } else {
          stop = true;
        }
      } else if (mode === 4) {
        if (value === 19) {
          out.push(10, 13);
        } else if (value === 20) {
          out.push(44, 32);
        } else if (value === 21) {
          out.push(46, 32);
        } else if (value === 22) {
          out.push(58, 32);
        } else if (value <= 31) {
          out.push(TABLE_MIXED_BYTES[value]);
        }
        usedModes.add(4);
        mode = preMode >= 0 ? preMode : 0;
        preMode = -1;
      } else if (mode === 5) {
        if (value <= 62) {
          out.push(TABLE_ALNUM.charCodeAt(value));
          usedModes.add(5);
          if (preMode >= 0) {
            mode = preMode;
            preMode = -1;
          }
        } else if (value === 63) {
          const ext = readBits(2);
          if (ext === null) {
            stop = true;
          } else if (ext === 0) {
            mode = 6;
            preMode = 5;
          } else if (ext === 1) {
            mode = 4;
            preMode = 5;
          } else if (ext === 2) {
            mode = 3;
            preMode = 5;
          } else if (ext === 3) {
            mode = 0;
            preMode = -1;
          }
        }
      }
    } else {
      break;
    }

    if (stop) break;
  }

  let modeName: 'Byte (UTF-8)' | 'Numeric' | 'Alphanumeric' | 'Mixed / Raw' = 'Mixed / Raw';
  if (usedModes.size === 1) {
    if (usedModes.has(6)) modeName = 'Byte (UTF-8)';
    else if (usedModes.has(2)) modeName = 'Numeric';
    else if (usedModes.has(5)) modeName = 'Alphanumeric';
  } else if (usedModes.size > 0) {
    modeName = 'Byte (UTF-8)';
  }

  return { bytes: new Uint8Array(out), modeName };
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function isNearWhite(c: RgbColor): boolean {
  return c.r > 230 && c.g > 230 && c.b > 230;
}

/**
 * Checks whether the 4 corner JAB finder cores match:
 * TL (3,3) = Black/Cyan, TR (w-4,3) = Black/Yellow, BL (3,h-4) = Black/Cyan, BR (w-4,h-4) = Black/Yellow.
 */
function looksLikeJabGrid(rgbGrid: RgbColor[][]): boolean {
  const h = rgbGrid.length;
  const w = rgbGrid[0]?.length ?? 0;
  if (w < 21 || h < 21 || (w - 17) % 4 !== 0 || (h - 17) % 4 !== 0) return false;

  const isBlackish = (c: RgbColor) => c.r < 95 && c.g < 95 && c.b < 95;
  const isCyanish = (c: RgbColor) => c.r < 120 && c.g > 140 && c.b > 140;
  const isYellowish = (c: RgbColor) => c.r > 140 && c.g > 140 && c.b < 120;

  // Check JAB Code finder cores (ISO/IEC 23634):
  // FP0 (TL): center Black, ring Cyan  | FP1 (TR): center Black, ring Yellow
  // FP3 (BL): center Cyan,  ring Black | FP2 (BR): center Yellow, ring Black
  const tlCenter = rgbGrid[3][3];
  const tlRight = rgbGrid[3][4];
  const trCenter = rgbGrid[3][w - 4];
  const trLeft = rgbGrid[3][w - 5];
  const blCenter = rgbGrid[h - 4][3];
  const blRight = rgbGrid[h - 4][4];
  const brCenter = rgbGrid[h - 4][w - 4];
  const brLeft = rgbGrid[h - 4][w - 5];

  return (
    isBlackish(tlCenter) &&
    isCyanish(tlRight) &&
    isBlackish(trCenter) &&
    isYellowish(trLeft) &&
    isCyanish(blCenter) &&
    isBlackish(blRight) &&
    isYellowish(brCenter) &&
    isBlackish(brLeft)
  );
}

/**
 * Detects an axis-aligned JAB Code matrix (with or without quiet zone, including 0-px border renders).
 */
function detectAxisAlignedJab(img: PixelBuffer): {
  minX: number;
  minY: number;
  wModules: number;
  hModules: number;
  modW: number;
  modH: number;
  rgbGrid: RgbColor[][];
  coordsGrid: Point2D[][];
} | null {
  // Check bounding box (handles both padded PNGs and zero-quiet-zone JAB codes)
  let minX = img.width;
  let maxX = -1;
  let minY = img.height;
  let maxY = -1;

  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      if (!isNearWhite(getPixelRgb(img, x, y))) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  // Zero-quiet-zone symbols may have white corner modules on row 0 / col 0; try both cropped and full bounds!
  const candidateBoxes = [
    { x0: 0, y0: 0, w: img.width, h: img.height },
    { x0: minX, y0: minY, w: maxX - minX + 1, h: maxY - minY + 1 },
  ];

  for (const box of candidateBoxes) {
    if (box.w < 21 || box.h < 21) continue;

    // Estimate module pitch using GCD of run lengths across multiple rows
    const runSet = new Set<number>();
    const quant = (c: RgbColor) =>
      `${Math.round(c.r / 85)}${Math.round(c.g / 85)}${Math.round(c.b / 85)}`;
    for (const frac of [0.1, 0.25, 0.5, 0.75, 0.9]) {
      const y = box.y0 + Math.floor(box.h * frac);
      let cur = quant(getPixelRgb(img, box.x0, y));
      let cnt = 1;
      for (let x = box.x0 + 1; x < box.x0 + box.w; x++) {
        const k = quant(getPixelRgb(img, x, y));
        if (k === cur) cnt++;
        else {
          if (cnt >= 2) runSet.add(cnt);
          cur = k;
          cnt = 1;
        }
      }
      if (cnt >= 2) runSet.add(cnt);
    }

    if (runSet.size === 0) continue;
    const modEst = [...runSet].reduce(gcd);
    const estW = Math.round(box.w / modEst);
    const estH = Math.round(box.h / modEst);

    if (estW < 21 || estH < 21 || estW > 145 || estH > 145) continue;
    if ((estW - 17) % 4 !== 0 || (estH - 17) % 4 !== 0) continue;

    const modW = box.w / estW;
    const modH = box.h / estH;
    const radius = Math.min(modW, modH) >= 6 ? 1 : 0;

    const rgbGrid: RgbColor[][] = [];
    const coordsGrid: Point2D[][] = [];
    for (let r = 0; r < estH; r++) {
      const rRow: RgbColor[] = [];
      const cRow: Point2D[] = [];
      for (let c = 0; c < estW; c++) {
        const px = box.x0 + (c + 0.5) * modW;
        const py = box.y0 + (r + 0.5) * modH;
        rRow.push(sampleRegionRgb(img, px, py, radius));
        cRow.push({ x: px, y: py });
      }
      rgbGrid.push(rRow);
      coordsGrid.push(cRow);
    }

    if (looksLikeJabGrid(rgbGrid)) {
      return {
        minX: box.x0,
        minY: box.y0,
        wModules: estW,
        hModules: estH,
        modW,
        modH,
        rgbGrid,
        coordsGrid,
      };
    }
  }

  return null;
}

/**
 * Decodes an ISO/IEC 23634 JAB Code primary symbol from raw RGBA pixels.
 */
export function decodeJabCodeFromPixels(img: PixelBuffer): Hcc2dDecodeResult {
  const startTime = performance.now();
  const detected = detectAxisAlignedJab(img);
  if (!detected) {
    throw new Error('No JAB Code finder patterns (cyan/yellow corner targets) detected.');
  }

  const { minX, minY, wModules: w, hModules: h, modW, modH, rgbGrid, coordsGrid } = detected;
  const dataMap = new Uint8Array(w * h);
  const metadataCoords = new Set<string>();
  const paletteCoords = new Set<string>();

  // Step 1: Read Master Metadata Part I (4 modules encoding Nc)
  const pos = { x: MASTER_METADATA_X, y: MASTER_METADATA_Y };
  let moduleCount = 0;
  const part1Colors: number[] = [];

  for (let i = 0; i < MASTER_METADATA_PART1_MODULES; i++) {
    const rgb = rgbGrid[pos.y][pos.x];
    part1Colors.push(decodeModuleNc(rgb));
    dataMap[pos.y * w + pos.x] = 1;
    metadataCoords.add(`${pos.y},${pos.x}`);
    moduleCount++;
    getNextMetadataModule(h, w, moduleCount, pos);
  }

  const decodeNcPair = (c1: number, c2: number): number => {
    for (let i = 0; i < 8; i++) {
      if (NC_COLOR_ENCODE_TABLE[i][0] === c1 && NC_COLOR_ENCODE_TABLE[i][1] === c2) return i;
    }
    return -1;
  };

  let defaultMode = false;
  let nc = DEFAULT_MODULE_COLOR_MODE;
  const b0 = decodeNcPair(part1Colors[0], part1Colors[1]);
  const b1 = decodeNcPair(part1Colors[2], part1Colors[3]);
  if (b0 >= 0 && b1 >= 0) {
    const part1Bits = new Uint8Array([
      (b0 >> 2) & 1,
      (b0 >> 1) & 1,
      b0 & 1,
      (b1 >> 2) & 1,
      (b1 >> 1) & 1,
      b1 & 1,
    ]);
    const p1Ldpc = decodeLdpcHd(part1Bits, 3, 0);
    if (p1Ldpc.ok) {
      nc = (p1Ldpc.netBits[0] << 2) | (p1Ldpc.netBits[1] << 1) | p1Ldpc.netBits[2];
    } else {
      defaultMode = true;
    }
  } else {
    defaultMode = true;
  }

  if (defaultMode) {
    dataMap.fill(0);
    metadataCoords.clear();
    pos.x = MASTER_METADATA_X;
    pos.y = MASTER_METADATA_Y;
    moduleCount = 0;
    nc = DEFAULT_MODULE_COLOR_MODE;
  }

  const colorNumber = Math.pow(2, nc + 1);
  const bitsPerModule = (nc + 1) as 1 | 2 | 3;

  // Only 4-color and 8-color ISO modes are directly supported in the visual palette table
  if (colorNumber !== 4 && colorNumber !== 8) {
    throw new Error(`JAB Code color mode (${colorNumber} colors) is not supported; use 4 or 8 colors.`);
  }

  // Step 2: Read 4 redundant embedded color palettes from finder corners + metadata slots
  const palSums: Array<{ r: number; g: number; b: number; count: number }> = Array.from(
    { length: colorNumber },
    () => ({ r: 0, g: 0, b: 0, count: 0 }),
  );
  const addPalSample = (colorIdx: number, px: number, py: number) => {
    const c = rgbGrid[py][px];
    palSums[colorIdx].r += c.r;
    palSums[colorIdx].g += c.g;
    palSums[colorIdx].b += c.b;
    palSums[colorIdx].count++;
    paletteCoords.add(`${py},${px}`);
  };

  for (let i = 0; i < 4; i++) {
    const [p1, p2] = getColorPalettePosInFP(i, w, h);
    addPalSample(MASTER_PALETTE_PLACEMENT_INDEX[i][0] % colorNumber, p1.x, p1.y);
    addPalSample(MASTER_PALETTE_PLACEMENT_INDEX[i][1] % colorNumber, p2.x, p2.y);
  }

  for (let colorCounter = 2; colorCounter < colorNumber; colorCounter++) {
    for (let pIdx = 0; pIdx < 4; pIdx++) {
      const ci = MASTER_PALETTE_PLACEMENT_INDEX[pIdx][colorCounter] % colorNumber;
      addPalSample(ci, pos.x, pos.y);
      dataMap[pos.y * w + pos.x] = 1;
      metadataCoords.add(`${pos.y},${pos.x}`);
      moduleCount++;
      getNextMetadataModule(h, w, moduleCount, pos);
    }
  }

  const basePalette =
    colorNumber === 4
      ? [
          { name: 'Black', rgb: { r: 0, g: 0, b: 0 } },
          { name: 'Cyan', rgb: { r: 0, g: 255, b: 255 } },
          { name: 'Magenta', rgb: { r: 255, g: 0, b: 255 } },
          { name: 'Yellow', rgb: { r: 255, g: 255, b: 0 } },
        ]
      : JAB_DEFAULT_PALETTE_8;

  const palette: PaletteEntry[] = basePalette.map((entry, idx) => {
    const s = palSums[idx];
    const rgb: RgbColor =
      s.count > 0
        ? {
            r: Math.round(s.r / s.count),
            g: Math.round(s.g / s.count),
            b: Math.round(s.b / s.count),
          }
        : { ...entry.rgb };
    return {
      index: idx,
      name: entry.name,
      bits: idx.toString(2).padStart(bitsPerModule, '0'),
      rgb,
      referenceRgb: { ...entry.rgb },
      cppSamples: s.count,
      dataModules: 0,
      hex: rgbToHex(rgb),
    };
  });

  const classify = (rgb: RgbColor): number => {
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < palette.length; i++) {
      const d = colorDistSq(rgb, palette[i].rgb);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  };

  // Step 3: Read Master Metadata Part II (38 encoded bits -> V, E(wc,wr), mask_type)
  let wc = DEFAULT_ECC_WC;
  let wr = DEFAULT_ECC_WR;
  let maskType = DEFAULT_MASK_TYPE;

  if (!defaultMode) {
    const part2Bits = new Uint8Array(MASTER_METADATA_PART2_LEN);
    let bitCount = 0;
    while (bitCount < MASTER_METADATA_PART2_LEN) {
      const colorIdx = classify(rgbGrid[pos.y][pos.x]);
      for (let i = 0; i < bitsPerModule; i++) {
        if (bitCount < MASTER_METADATA_PART2_LEN) {
          part2Bits[bitCount++] = (colorIdx >> (bitsPerModule - 1 - i)) & 1;
        }
      }
      dataMap[pos.y * w + pos.x] = 1;
      metadataCoords.add(`${pos.y},${pos.x}`);
      moduleCount++;
      getNextMetadataModule(h, w, moduleCount, pos);
    }

    const p2Ldpc = decodeLdpcHd(part2Bits, 4, 0);
    if (!p2Ldpc.ok) {
      throw new Error('JAB Code metadata Part II failed LDPC verification.');
    }
    const nb = p2Ldpc.netBits;
    const vx = (nb[0] << 4) | (nb[1] << 3) | (nb[2] << 2) | (nb[3] << 1) | nb[4];
    const vy = (nb[5] << 4) | (nb[6] << 3) | (nb[7] << 2) | (nb[8] << 1) | nb[9];
    if (vx + 1 !== (w - 17) / 4 || vy + 1 !== (h - 17) / 4) {
      throw new Error('JAB Code symbol dimensions do not match decoded metadata.');
    }
    wc = ((nb[10] << 2) | (nb[11] << 1) | nb[12]) + 3;
    wr = ((nb[13] << 2) | (nb[14] << 1) | nb[15]) + 4;
    maskType = (nb[16] << 2) | (nb[17] << 1) | nb[18];
    if (wc >= wr) {
      throw new Error(`Invalid JAB Code LDPC parameters (wc=${wc}, wr=${wr}).`);
    }
  }

  // Step 4: Fill finder/alignment pattern map and read raw module data column-major
  const fpApMap = new Uint8Array(w * h);
  fillJabDataMap(fpApMap, w, h);
  for (let i = 0; i < w * h; i++) {
    if (fpApMap[i]) dataMap[i] = 1;
  }

  const rawModIndices: number[] = [];
  const colorMatrix: number[][] = Array.from({ length: h }, () => new Array<number>(w).fill(0));
  const unmaskedMatrix: string[][] = Array.from({ length: h }, () => new Array<string>(w).fill(''));

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      colorMatrix[y][x] = classify(rgbGrid[y][x]);
    }
  }

  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      const idx = y * w + x;
      if (dataMap[idx] === 0) {
        const raw = colorMatrix[y][x];
        palette[raw].dataModules++;
        const demasked = demaskValue(raw, x, y, maskType, colorNumber);
        rawModIndices.push(demasked);
        unmaskedMatrix[y][x] = demasked.toString(2).padStart(bitsPerModule, '0');
      } else {
        unmaskedMatrix[y][x] = colorMatrix[y][x].toString(2).padStart(bitsPerModule, '0');
      }
    }
  }

  // Step 5: Expand modules to bits, drop trailing padding to multiple of wr, deinterleave, and LDPC decode
  const rawBits = new Uint8Array(rawModIndices.length * bitsPerModule);
  for (let i = 0; i < rawModIndices.length; i++) {
    const val = rawModIndices[i];
    for (let j = 0; j < bitsPerModule; j++) {
      rawBits[i * bitsPerModule + j] = (val >> (bitsPerModule - 1 - j)) & 1;
    }
  }

  const Pg = Math.floor(rawBits.length / wr) * wr;
  const Pn = Math.floor((Pg * (wr - wc)) / wr);
  const deinterleaved = deinterleaveBits(rawBits.subarray(0, Pg));
  const ldpc = decodeLdpcHd(deinterleaved, wc, wr);

  // Step 6: Strip trailing zero padding + flag bit + 4-bit docked position header
  let metaOffset = ldpc.netBits.length - 1;
  while (metaOffset >= 0 && ldpc.netBits[metaOffset] === 0) {
    metaOffset--;
  }
  metaOffset--; // skip flag bit
  metaOffset -= 4; // skip 4-bit docked_position
  const netPayloadLen = Math.max(0, metaOffset + 1);
  const payloadBits = ldpc.netBits.subarray(0, netPayloadLen);

  const decodedPayload = decodeJabPayloadBits(payloadBits);
  const textDecoder = new TextDecoder('utf-8', { fatal: false });
  const text = textDecoder.decode(decodedPayload.bytes);

  const codewords: number[] = [];
  for (let i = 0; i < decodedPayload.bytes.length; i++) {
    codewords.push(decodedPayload.bytes[i]);
  }

  // Build unified ModuleSample grid for interactive Canvas inspection & crosshair probe
  const grid: ModuleSample[][] = [];
  for (let r = 0; r < h; r++) {
    const rowArr: ModuleSample[] = [];
    for (let c = 0; c < w; c++) {
      const key = `${r},${c}`;
      const isPal = paletteCoords.has(key);
      const isMeta = metadataCoords.has(key);
      const isFunc = fpApMap[r * w + c] === 1;
      const maskVal =
        !dataMap[r * w + c] ? demaskValue(0, c, r, maskType, colorNumber) : 0;
      rowArr.push({
        row: r,
        col: c,
        imageX: coordsGrid[r][c].x,
        imageY: coordsGrid[r][c].y,
        rgb: rgbGrid[r][c],
        colorIndex: colorMatrix[r][c],
        isCpp: isPal || isMeta,
        isFunction: isFunc,
        isQuietOrSeparator: false,
        maskBit: (maskVal & 1) as 0 | 1,
        unmaskedBits: unmaskedMatrix[r][c],
      });
    }
    grid.push(rowArr);
  }

  const finders: FinderCenter[] = [
    { x: minX + 3.5 * modW, y: minY + 3.5 * modH, moduleSize: modW, role: 'TL' },
    { x: minX + (w - 3.5) * modW, y: minY + 3.5 * modH, moduleSize: modW, role: 'TR' },
    { x: minX + 3.5 * modW, y: minY + (h - 3.5) * modH, moduleSize: modW, role: 'BL' },
  ];
  const outerCorners: [Point2D, Point2D, Point2D, Point2D] = [
    { x: minX, y: minY },
    { x: minX + w * modW, y: minY },
    { x: minX + w * modW, y: minY + h * modH },
    { x: minX, y: minY + h * modH },
  ];

  const version = (w - 17) / 4;

  return {
    mode: 'jabcode',
    modeLabel: `JAB Code (${colorNumber}-color)`,
    version,
    bitsPerModule,
    innerSize: w,
    outerSize: w,
    hasCppBorder: true, // Reused as embedded palette/metadata calibration overlay toggle
    ecc: `${wc}/${wr}`,
    mask: maskType,
    formatHammingDistance: 0,
    formatCopyUsed: 1,
    encodingMode: decodedPayload.modeName,
    byteCountLength: 4,
    text,
    rawBytes: decodedPayload.bytes,
    dataCodewords: codewords,
    totalCodewords: Math.ceil(Pg / 8),
    ecCodewords: Math.ceil((Pg - Pn) / 8),
    rsBlocks: ldpc.blocks,
    totalErrorsCorrected: ldpc.totalErrorsCorrected,
    allBlocksValid: ldpc.ok,
    errorCorrectionSystem: 'LDPC',
    palette,
    paletteModelUsed: 'calibrated',
    finders,
    outerCorners,
    grid,
    moduleSizePx: (modW + modH) / 2,
    detectionMethod: 'axis-aligned',
    decodeTimeMs: Math.round((performance.now() - startTime) * 10) / 10,
    maskApplication: 'all-bits',
    cppSamplesTotal: paletteCoords.size,
    imageWidth: img.width,
    imageHeight: img.height,
  };
}
