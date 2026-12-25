/**
 * Pure, dependency-free HCC2D4 / HCC2D8 / QR decoder.
 * Works identically in browsers (ImageData from Canvas) and Node.js tests.
 *
 * Implements:
 * 1. Exact axis-aligned module detection (for crisp digital PNG/WebP renders).
 * 2. 1:1:3:1:1 finder pattern detection + 2D homography rectification (for photos/camera scans).
 * 3. Outer 1-module Color Palette Pattern (CPP) border detection & centroid calibration.
 * 4. Standard ISO/IEC 18004 Format Information BCH(15,5) decoding.
 * 5. Multi-bit-plane unmasking, zigzag codeword extraction & interleaved GF(256) Reed-Solomon repair.
 * 6. UTF-8 Byte (both HCC2D 16-bit count and standard QR count), Numeric, and Alphanumeric decoding.
 */

import { computeHomography, projectPoint, type Point2D } from './homography';
import {
  buildFunctionMask,
  decodeFormatInfo,
  FORMAT_COORDS_1,
  getDataCoords,
  getEcBlockSpec,
  getFormatCoords2,
  getMaskBit,
  type EccLevel,
} from './qrTables';
import { rsDecode } from './reedSolomon';

export type Hcc2dMode = 'hcc2d4' | 'hcc2d8' | 'qr' | 'jabcode';
export type PaletteModel = 'auto' | 'screen' | 'print';

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface PaletteEntry {
  index: number;
  name: string;
  bits: string;
  rgb: RgbColor;
  referenceRgb: RgbColor;
  cppSamples: number;
  dataModules: number;
  hex: string;
}

export interface RsBlockReport {
  blockIndex: number;
  groupIndex: number;
  dataLen: number;
  ecLen: number;
  syndromeZerosBefore: number;
  errorsCorrected: number;
  ok: boolean;
}

export interface ModuleSample {
  row: number; // In outer S×S grid
  col: number;
  imageX: number;
  imageY: number;
  rgb: RgbColor;
  colorIndex: number;
  isCpp: boolean;
  isFunction: boolean;
  isQuietOrSeparator: boolean;
  maskBit: 0 | 1;
  unmaskedBits: string;
}

export interface FinderCenter {
  x: number;
  y: number;
  moduleSize: number;
  role: 'TL' | 'TR' | 'BL';
}

export interface DecodeOptions {
  paletteModel?: PaletteModel;
  useCppCalibration?: boolean;
  forcedMode?: 'auto' | Hcc2dMode;
  darkThreshold?: number; // 0..255 manual override for finder/format binarization
}

export interface Hcc2dDecodeResult {
  mode: Hcc2dMode;
  modeLabel: string;
  version: number;
  bitsPerModule: 1 | 2 | 3;
  innerSize: number; // N = 4V + 17
  outerSize: number; // S = N + 2 (with CPP) or N (without CPP)
  hasCppBorder: boolean;
  ecc: EccLevel | string;
  mask: number;
  formatHammingDistance: number;
  formatCopyUsed: 1 | 2;
  encodingMode: 'Byte (UTF-8)' | 'Numeric' | 'Alphanumeric' | 'Mixed / Raw';
  byteCountLength: number;
  text: string;
  rawBytes: Uint8Array;
  dataCodewords: number[];
  totalCodewords: number;
  ecCodewords: number;
  rsBlocks: RsBlockReport[];
  totalErrorsCorrected: number;
  allBlocksValid: boolean;
  errorCorrectionSystem?: 'Reed-Solomon' | 'LDPC';
  palette: PaletteEntry[];
  paletteModelUsed: 'screen' | 'print' | 'calibrated';
  finders: FinderCenter[];
  outerCorners: [Point2D, Point2D, Point2D, Point2D]; // TL, TR, BR, BL in image coordinates
  grid: ModuleSample[][];
  moduleSizePx: number;
  detectionMethod: 'axis-aligned' | 'homography';
  decodeTimeMs: number;
  maskApplication: 'all-bits' | 'msb-only';
  cppSamplesTotal: number;
  imageWidth: number;
  imageHeight: number;
}

export interface PixelBuffer {
  data: Uint8ClampedArray | Uint8Array;
  width: number;
  height: number;
}

const HCC2D4_SCREEN: ReadonlyArray<{ name: string; rgb: RgbColor }> = [
  { name: 'Black', rgb: { r: 0, g: 0, b: 0 } },
  { name: 'Red', rgb: { r: 220, g: 0, b: 0 } },
  { name: 'Cyan', rgb: { r: 0, g: 200, b: 220 } },
  { name: 'White', rgb: { r: 255, g: 255, b: 255 } },
];

const HCC2D4_PRINT: ReadonlyArray<{ name: string; rgb: RgbColor }> = [
  { name: 'Black', rgb: { r: 20, g: 20, b: 20 } },
  { name: 'Red', rgb: { r: 200, g: 40, b: 40 } },
  { name: 'Cyan', rgb: { r: 0, g: 165, b: 205 } },
  { name: 'White', rgb: { r: 248, g: 248, b: 246 } },
];

const HCC2D8_SCREEN: ReadonlyArray<{ name: string; rgb: RgbColor }> = [
  { name: 'Black', rgb: { r: 0, g: 0, b: 0 } },
  { name: 'Blue', rgb: { r: 0, g: 0, b: 220 } },
  { name: 'Red', rgb: { r: 220, g: 0, b: 0 } },
  { name: 'Magenta', rgb: { r: 220, g: 0, b: 220 } },
  { name: 'Green', rgb: { r: 0, g: 200, b: 0 } },
  { name: 'Cyan', rgb: { r: 0, g: 200, b: 220 } },
  { name: 'Yellow', rgb: { r: 230, g: 220, b: 0 } },
  { name: 'White', rgb: { r: 255, g: 255, b: 255 } },
];

const HCC2D8_PRINT: ReadonlyArray<{ name: string; rgb: RgbColor }> = [
  { name: 'Black', rgb: { r: 20, g: 20, b: 20 } },
  { name: 'Blue', rgb: { r: 30, g: 60, b: 170 } },
  { name: 'Red', rgb: { r: 200, g: 35, b: 40 } },
  { name: 'Magenta', rgb: { r: 190, g: 40, b: 145 } },
  { name: 'Green', rgb: { r: 30, g: 160, b: 60 } },
  { name: 'Cyan', rgb: { r: 0, g: 165, b: 205 } },
  { name: 'Yellow', rgb: { r: 235, g: 205, b: 30 } },
  { name: 'White', rgb: { r: 248, g: 248, b: 246 } },
];

const QR_PALETTE: ReadonlyArray<{ name: string; rgb: RgbColor }> = [
  { name: 'Black', rgb: { r: 0, g: 0, b: 0 } },
  { name: 'White', rgb: { r: 255, g: 255, b: 255 } },
];

const ALPHANUMERIC_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';

function rgbToHex(c: RgbColor): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    clamp(c.r).toString(16).padStart(2, '0') +
    clamp(c.g).toString(16).padStart(2, '0') +
    clamp(c.b).toString(16).padStart(2, '0')
  ).toUpperCase();
}

function colorDistSq(a: RgbColor, b: RgbColor): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  // Weighted Euclidean distance slightly prioritizing green luminance
  return 2 * dr * dr + 3 * dg * dg + 2 * db * db;
}

function luminance(c: RgbColor): number {
  return 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
}

function getPixelRgb(img: PixelBuffer, x: number, y: number): RgbColor {
  const ix = Math.max(0, Math.min(img.width - 1, Math.round(x)));
  const iy = Math.max(0, Math.min(img.height - 1, Math.round(y)));
  const idx = (iy * img.width + ix) * 4;
  const a = img.data[idx + 3];
  if (a < 128) {
    // Composite transparent pixels over white
    const alpha = a / 255;
    return {
      r: img.data[idx] * alpha + 255 * (1 - alpha),
      g: img.data[idx + 1] * alpha + 255 * (1 - alpha),
      b: img.data[idx + 2] * alpha + 255 * (1 - alpha),
    };
  }
  return { r: img.data[idx], g: img.data[idx + 1], b: img.data[idx + 2] };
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

function computeOtsuThreshold(img: PixelBuffer): number {
  const hist = new Uint32Array(256);
  const stepX = Math.max(1, Math.floor(img.width / 160));
  const stepY = Math.max(1, Math.floor(img.height / 160));
  let total = 0;
  for (let y = 0; y < img.height; y += stepY) {
    for (let x = 0; x < img.width; x += stepX) {
      const lum = Math.round(luminance(getPixelRgb(img, x, y)));
      hist[Math.max(0, Math.min(255, lum))]++;
      total++;
    }
  }
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sumB = 0;
  let wB = 0;
  let maxVar = -1;
  let bestT = 128;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (wB === 0) continue;
    const wF = total - wB;
    if (wF === 0) break;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > maxVar) {
      maxVar = between;
      bestT = t;
    }
  }
  // Bias slightly darker for HCC2D so saturated red/cyan aren't falsely flagged as black finders
  return Math.max(60, Math.min(180, bestT * 0.72));
}

function isNearBlack(c: RgbColor, threshold: number): boolean {
  const maxCh = Math.max(c.r, c.g, c.b);
  return luminance(c) < threshold && maxCh < Math.max(115, threshold + 30);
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

/**
 * Checks whether a 5-run sequence matches the QR finder ratio 1:1:3:1:1.
 */
function checkFinderRatio(counts: readonly number[]): number | null {
  const total = counts[0] + counts[1] + counts[2] + counts[3] + counts[4];
  if (total < 7) return null;
  const mod = total / 7;
  const tol = mod * 0.55;
  if (
    Math.abs(counts[0] - mod) < tol &&
    Math.abs(counts[1] - mod) < tol &&
    Math.abs(counts[2] - 3 * mod) < tol &&
    Math.abs(counts[3] - mod) < tol &&
    Math.abs(counts[4] - mod) < tol
  ) {
    return mod;
  }
  return null;
}

interface RawFinder {
  x: number;
  y: number;
  mod: number;
  count: number;
}

function isWhiteColor(c: RgbColor): boolean {
  return c.r > 215 && c.g > 215 && c.b > 215;
}

function crossCheckVertical(
  img: PixelBuffer,
  cx: number,
  startY: number,
  maxCount: number,
  expectedTotal: number,
  threshold: number,
): { centerY: number; total: number } | null {
  const counts = [0, 0, 0, 0, 0];
  let y = Math.round(startY);
  const x = Math.round(cx);

  while (y >= 0 && isNearBlack(getPixelRgb(img, x, y), threshold)) {
    counts[2]++;
    y--;
  }
  if (y < 0) return null;
  while (y >= 0 && !isNearBlack(getPixelRgb(img, x, y), threshold) && counts[1] <= maxCount) {
    counts[1]++;
    y--;
  }
  if (y < 0 || counts[1] > maxCount) return null;
  while (y >= 0 && isNearBlack(getPixelRgb(img, x, y), threshold) && counts[0] <= maxCount) {
    counts[0]++;
    y--;
  }
  if (counts[0] > maxCount) return null;

  y = Math.round(startY) + 1;
  while (y < img.height && isNearBlack(getPixelRgb(img, x, y), threshold)) {
    counts[2]++;
    y++;
  }
  if (y >= img.height) return null;
  while (y < img.height && !isNearBlack(getPixelRgb(img, x, y), threshold) && counts[3] <= maxCount) {
    counts[3]++;
    y++;
  }
  if (y >= img.height || counts[3] > maxCount) return null;
  while (y < img.height && isNearBlack(getPixelRgb(img, x, y), threshold) && counts[4] <= maxCount) {
    counts[4]++;
    y++;
  }
  if (counts[4] > maxCount) return null;

  const total = counts[0] + counts[1] + counts[2] + counts[3] + counts[4];
  if (Math.abs(total - expectedTotal) * 5 >= expectedTotal * 2) return null;
  if (checkFinderRatio(counts) === null) return null;

  const centerY = y - counts[4] - counts[3] - counts[2] / 2;
  return { centerY, total };
}

function crossCheckHorizontal(
  img: PixelBuffer,
  cy: number,
  startX: number,
  maxCount: number,
  expectedTotal: number,
  threshold: number,
): { centerX: number; total: number } | null {
  const counts = [0, 0, 0, 0, 0];
  let x = Math.round(startX);
  const y = Math.round(cy);

  while (x >= 0 && isNearBlack(getPixelRgb(img, x, y), threshold)) {
    counts[2]++;
    x--;
  }
  if (x < 0) return null;
  while (x >= 0 && !isNearBlack(getPixelRgb(img, x, y), threshold) && counts[1] <= maxCount) {
    counts[1]++;
    x--;
  }
  if (x < 0 || counts[1] > maxCount) return null;
  while (x >= 0 && isNearBlack(getPixelRgb(img, x, y), threshold) && counts[0] <= maxCount) {
    counts[0]++;
    x--;
  }
  if (counts[0] > maxCount) return null;

  x = Math.round(startX) + 1;
  while (x < img.width && isNearBlack(getPixelRgb(img, x, y), threshold)) {
    counts[2]++;
    x++;
  }
  if (x >= img.width) return null;
  while (x < img.width && !isNearBlack(getPixelRgb(img, x, y), threshold) && counts[3] <= maxCount) {
    counts[3]++;
    x++;
  }
  if (x >= img.width || counts[3] > maxCount) return null;
  while (x < img.width && isNearBlack(getPixelRgb(img, x, y), threshold) && counts[4] <= maxCount) {
    counts[4]++;
    x++;
  }
  if (counts[4] > maxCount) return null;

  const total = counts[0] + counts[1] + counts[2] + counts[3] + counts[4];
  if (Math.abs(total - expectedTotal) * 5 >= expectedTotal * 2) return null;
  if (checkFinderRatio(counts) === null) return null;

  const centerX = x - counts[4] - counts[3] - counts[2] / 2;
  return { centerX, total };
}

/**
 * Finds the 3 QR/HCC2D finder pattern centers using 1:1:3:1:1 scanline clustering.
 */
function detectFinderPatterns(img: PixelBuffer, threshold: number): FinderCenter[] | null {
  const candidates: RawFinder[] = [];
  const rowStep = Math.max(1, Math.floor(img.height / 240));

  for (let y = 0; y < img.height; y += rowStep) {
    const state = [0, 0, 0, 0, 0];
    let currentState = 0;

    for (let x = 0; x < img.width; x++) {
      const dark = isNearBlack(getPixelRgb(img, x, y), threshold);
      if (dark) {
        if ((currentState & 1) === 1) currentState++;
        state[currentState]++;
      } else {
        if ((currentState & 1) === 0) {
          if (currentState === 4) {
            const mod = checkFinderRatio(state);
            if (mod !== null) {
              const total = state[0] + state[1] + state[2] + state[3] + state[4];
              const cx0 = x - state[4] - state[3] - state[2] / 2;
              const vCheck = crossCheckVertical(img, cx0, y, state[2], total, threshold);
              if (vCheck) {
                const hCheck = crossCheckHorizontal(
                  img,
                  vCheck.centerY,
                  cx0,
                  state[2],
                  total,
                  threshold,
                );
                if (hCheck) {
                  const estMod = (total + vCheck.total + hCheck.total) / 21;
                  // Cluster with existing nearby candidates
                  let merged = false;
                  for (const cand of candidates) {
                    const dist = Math.hypot(cand.x - hCheck.centerX, cand.y - vCheck.centerY);
                    if (dist < estMod * 3 && Math.abs(cand.mod - estMod) <= Math.max(1.5, estMod * 0.4)) {
                      const n = cand.count + 1;
                      cand.x = (cand.x * cand.count + hCheck.centerX) / n;
                      cand.y = (cand.y * cand.count + vCheck.centerY) / n;
                      cand.mod = (cand.mod * cand.count + estMod) / n;
                      cand.count = n;
                      merged = true;
                      break;
                    }
                  }
                  if (!merged) {
                    candidates.push({
                      x: hCheck.centerX,
                      y: vCheck.centerY,
                      mod: estMod,
                      count: 1,
                    });
                  }
                }
              }
            }
            state[0] = state[2];
            state[1] = state[3];
            state[2] = state[4];
            state[3] = 1;
            state[4] = 0;
            currentState = 3;
          } else {
            state[++currentState]++;
          }
        } else {
          state[currentState]++;
        }
      }
    }
  }

  // Keep strongest 3 candidates that form roughly a right triangle
  candidates.sort((a, b) => b.count - a.count);
  const top = candidates.slice(0, 6);
  if (top.length < 3) return null;

  let bestTriple: [RawFinder, RawFinder, RawFinder] | null = null;
  let bestScore = Infinity;

  for (let i = 0; i < top.length; i++) {
    for (let j = i + 1; j < top.length; j++) {
      for (let k = j + 1; k < top.length; k++) {
        const tri: [RawFinder, RawFinder, RawFinder] = [top[i], top[j], top[k]];
        const avgMod = (tri[0].mod + tri[1].mod + tri[2].mod) / 3;
        if (
          Math.abs(tri[0].mod - avgMod) > avgMod * 0.35 ||
          Math.abs(tri[1].mod - avgMod) > avgMod * 0.35 ||
          Math.abs(tri[2].mod - avgMod) > avgMod * 0.35
        ) {
          continue;
        }
        const d01 = Math.hypot(tri[0].x - tri[1].x, tri[0].y - tri[1].y);
        const d12 = Math.hypot(tri[1].x - tri[2].x, tri[1].y - tri[2].y);
        const d20 = Math.hypot(tri[2].x - tri[0].x, tri[2].y - tri[0].y);
        const sides = [d01, d12, d20].sort((a, b) => a - b);
        if (sides[0] < avgMod * 12) continue;
        // Prefer isosceles right triangle (leg ratio close to 1, hyp/leg close to sqrt(2))
        const legErr = Math.abs(sides[1] - sides[0]) / sides[0];
        const hypErr = Math.abs(sides[2] - sides[0] * Math.SQRT2) / (sides[0] * Math.SQRT2);
        const countBonus = -(tri[0].count + tri[1].count + tri[2].count) * 0.005;
        const score = legErr + hypErr + countBonus;
        if (score < bestScore && legErr < 0.25 && hypErr < 0.25) {
          bestScore = score;
          bestTriple = tri;
        }
      }
    }
  }

  if (!bestTriple) return null;

  // Order into TL (right-angle vertex), TR, BL using cross product
  const [a, b, c] = bestTriple;
  const distAB = Math.hypot(a.x - b.x, a.y - b.y);
  const distBC = Math.hypot(b.x - c.x, b.y - c.y);
  const distCA = Math.hypot(c.x - a.x, c.y - a.y);

  let tl: RawFinder;
  let p1: RawFinder;
  let p2: RawFinder;
  if (distBC >= distAB && distBC >= distCA) {
    tl = a;
    p1 = b;
    p2 = c;
  } else if (distCA >= distAB && distCA >= distBC) {
    tl = b;
    p1 = a;
    p2 = c;
  } else {
    tl = c;
    p1 = a;
    p2 = b;
  }

  // (p1 - tl) × (p2 - tl): in screen coordinates (+y down), positive means p1 is TR and p2 is BL
  const cross = (p1.x - tl.x) * (p2.y - tl.y) - (p1.y - tl.y) * (p2.x - tl.x);
  const tr = cross > 0 ? p1 : p2;
  const bl = cross > 0 ? p2 : p1;

  return [
    { x: tl.x, y: tl.y, moduleSize: tl.mod, role: 'TL' },
    { x: tr.x, y: tr.y, moduleSize: tr.mod, role: 'TR' },
    { x: bl.x, y: bl.y, moduleSize: bl.mod, role: 'BL' },
  ];
}

interface AxisAlignedBounds {
  minX: number;
  minY: number;
  outerSize: number;
  moduleSize: number;
}

/**
 * Fast exact grid detector for clean digital renders (PNG/WebP/SVG rasterizations).
 */
function detectAxisAlignedGrid(img: PixelBuffer): AxisAlignedBounds | null {
  let minX = img.width;
  let maxX = -1;
  let minY = img.height;
  let maxY = -1;

  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      const c = getPixelRgb(img, x, y);
      if (!isWhiteColor(c)) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) return null;
  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  if (Math.abs(w - h) > Math.max(4, Math.min(w, h) * 0.04)) return null;

  // Estimate module size from GCD of run lengths across several scanlines through the code
  const runSet = new Set<number>();
  const sampleYs = [
    minY + Math.floor(h * 0.15),
    minY + Math.floor(h * 0.25),
    minY + Math.floor(h * 0.5),
    minY + Math.floor(h * 0.75),
    minY + Math.floor(h * 0.85),
  ];

  const quantColor = (c: RgbColor): string => {
    const q = (v: number) => Math.round(v / 64);
    return `${q(c.r)}${q(c.g)}${q(c.b)}`;
  };

  for (const y of sampleYs) {
    let cur = quantColor(getPixelRgb(img, minX, y));
    let cnt = 1;
    for (let x = minX + 1; x <= maxX; x++) {
      const key = quantColor(getPixelRgb(img, x, y));
      if (key === cur) {
        cnt++;
      } else {
        if (cnt >= 2) runSet.add(cnt);
        cur = key;
        cnt = 1;
      }
    }
    if (cnt >= 2) runSet.add(cnt);
  }

  if (runSet.size === 0) return null;

  let mod = [...runSet].reduce(gcd);
  if (mod < 2) {
    // Fallback: median of smallest run lengths near minimum
    const sorted = [...runSet].sort((a, b) => a - b);
    mod = sorted[0];
  }

  const estSize = Math.round(w / mod);
  const exactResidual = Math.abs(w - estSize * mod);

  // Valid sizes are 4V+17 (no CPP) or 4V+19 (with CPP), i.e., odd numbers >= 21
  if (exactResidual <= mod * 0.25 && estSize >= 21 && estSize <= 179 && estSize % 2 === 1) {
    const trueMod = w / estSize;
    // Quick finder sanity check at offset 0 (no CPP) or 1 (with CPP)
    for (const off of [1, 0]) {
      const sx = minX + (off + 3.5) * trueMod;
      const sy = minY + (off + 3.5) * trueMod;
      const center = getPixelRgb(img, sx, sy);
      const ring = getPixelRgb(img, minX + (off + 1.5) * trueMod, minY + (off + 3.5) * trueMod);
      const outer = getPixelRgb(img, minX + (off + 0.5) * trueMod, minY + (off + 3.5) * trueMod);
      if (luminance(center) < 90 && luminance(ring) > 190 && luminance(outer) < 90) {
        return {
          minX,
          minY,
          outerSize: estSize,
          moduleSize: trueMod,
        };
      }
    }
  }

  return null;
}

/**
 * Checks whether a single outer row/column has the cyclic Color Palette Pattern (CPP) border
 * and determines how many distinct colors are present (4 for HCC2D4, 8 for HCC2D8, 0 for plain QR).
 */
function analyzeCppBorder(outerRgb: RgbColor[][]): {
  hasCpp: boolean;
  cppSamples: Array<{ row: number; col: number; paletteIndex: number; rgb: RgbColor }>;
  distinctColors: number;
} {
  const S = outerRgb.length;
  const cppSamples: Array<{ row: number; col: number; paletteIndex: number; rgb: RgbColor }> = [];

  // Helper to check if a slice of outer border modules contains non-white (chromatic) modules
  const topSlice = outerRgb[0].slice(9, S - 9);
  const bottomSlice = outerRgb[S - 1].slice(9, S - 1);
  const leftSlice = outerRgb.slice(9, S - 9).map((r) => r[0]);
  const rightSlice = outerRgb.slice(9, S - 9).map((r) => r[S - 1]);

  const hasChroma = (cells: RgbColor[]) =>
    cells.some((c) => Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b) > 70);

  const isCpp =
    topSlice.length >= 4 &&
    (hasChroma(topSlice) || hasChroma(bottomSlice) || hasChroma(leftSlice) || hasChroma(rightSlice));

  if (!isCpp) {
    return { hasCpp: false, cppSamples: [], distinctColors: 0 };
  }

  // Detect period (4 for HCC2D4, 8 for HCC2D8) from the bottom or right border (longest sequences)
  const checkPeriod = (seq: RgbColor[], period: number): number => {
    if (seq.length < period + 2) return Infinity;
    let err = 0;
    let pairs = 0;
    for (let i = 0; i + period < seq.length; i++) {
      err += colorDistSq(seq[i], seq[i + period]);
      pairs++;
    }
    return pairs > 0 ? Math.sqrt(err / pairs) : Infinity;
  };

  const err4 = Math.min(checkPeriod(bottomSlice, 4), checkPeriod(rightSlice, 4));
  const err8 = Math.min(checkPeriod(bottomSlice, 8), checkPeriod(rightSlice, 8));

  // If period 4 has very low repetition error, it's definitely a 4-color CPP!
  const period = err4 < 130 ? 4 : err8 < 130 ? 8 : 4;

  // Record CPP coordinates and cyclic palette index
  // Verified from HCC2D v0.9.0 & sample image:
  // Top (r=0, c=9..S-10): 0,1,2,3,...
  // Bottom (r=S-1, c=9..S-2): 0,1,2,3,...
  // Right (c=S-1, r=9..S-2): 0,1,2,3,...
  // Left (c=0, r=9..S-10): 0, (p-1), (p-2), ..., 1, ...
  for (let c = 9; c <= S - 10; c++) {
    cppSamples.push({
      row: 0,
      col: c,
      paletteIndex: (c - 9) % period,
      rgb: outerRgb[0][c],
    });
  }
  for (let c = 9; c <= S - 2; c++) {
    cppSamples.push({
      row: S - 1,
      col: c,
      paletteIndex: (c - 9) % period,
      rgb: outerRgb[S - 1][c],
    });
  }
  for (let r = 9; r <= S - 2; r++) {
    cppSamples.push({
      row: r,
      col: S - 1,
      paletteIndex: (r - 9) % period,
      rgb: outerRgb[r][S - 1],
    });
  }
  for (let r = 9; r <= S - 10; r++) {
    const idx = (period - ((r - 9) % period)) % period;
    cppSamples.push({
      row: r,
      col: 0,
      paletteIndex: idx,
      rgb: outerRgb[r][0],
    });
  }

  return { hasCpp: true, cppSamples, distinctColors: period };
}

function getReferencePalette(mode: Hcc2dMode, model: 'screen' | 'print') {
  if (mode === 'qr') return QR_PALETTE;
  if (mode === 'hcc2d8') return model === 'print' ? HCC2D8_PRINT : HCC2D8_SCREEN;
  return model === 'print' ? HCC2D4_PRINT : HCC2D4_SCREEN;
}

function buildCalibratedPalette(
  mode: Hcc2dMode,
  model: 'screen' | 'print',
  useCpp: boolean,
  cppSamples: Array<{ paletteIndex: number; rgb: RgbColor }>,
): { palette: PaletteEntry[]; paletteModelUsed: 'screen' | 'print' | 'calibrated' } {
  const ref = getReferencePalette(mode, model);
  const bpp = mode === 'hcc2d8' ? 3 : mode === 'hcc2d4' ? 2 : 1;
  const counts = new Array<number>(ref.length).fill(0);
  const sums = ref.map(() => ({ r: 0, g: 0, b: 0 }));

  let usedCalibration = false;
  if (useCpp && cppSamples.length > 0 && mode !== 'qr') {
    for (const s of cppSamples) {
      if (s.paletteIndex >= 0 && s.paletteIndex < ref.length) {
        sums[s.paletteIndex].r += s.rgb.r;
        sums[s.paletteIndex].g += s.rgb.g;
        sums[s.paletteIndex].b += s.rgb.b;
        counts[s.paletteIndex]++;
      }
    }
    // Only trust calibration if every palette color was observed at least once
    usedCalibration = counts.every((c) => c >= 1);
  }

  const palette: PaletteEntry[] = ref.map((entry, idx) => {
    const rgb: RgbColor =
      usedCalibration && counts[idx] > 0
        ? {
            r: Math.round(sums[idx].r / counts[idx]),
            g: Math.round(sums[idx].g / counts[idx]),
            b: Math.round(sums[idx].b / counts[idx]),
          }
        : { ...entry.rgb };
    return {
      index: idx,
      name: entry.name,
      bits: idx.toString(2).padStart(bpp, '0'),
      rgb,
      referenceRgb: { ...entry.rgb },
      cppSamples: counts[idx],
      dataModules: 0,
      hex: rgbToHex(rgb),
    };
  });

  return {
    palette,
    paletteModelUsed: usedCalibration ? 'calibrated' : model,
  };
}

function classifyColor(rgb: RgbColor, palette: ReadonlyArray<PaletteEntry>): number {
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < palette.length; i++) {
    const d = colorDistSq(rgb, palette[i].rgb);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function bitsToBytes(bits: ReadonlyArray<number>): number[] {
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) {
      b = (b << 1) | (bits[i + j] & 1);
    }
    bytes.push(b);
  }
  return bytes;
}

/**
 * Decodes the bitstream payload into text and structured metadata.
 */
function parsePayloadBitstream(
  dataCodewords: number[],
  version: number,
  mode: Hcc2dMode,
): {
  text: string;
  rawBytes: Uint8Array;
  encodingMode: Hcc2dDecodeResult['encodingMode'];
  byteCountLength: number;
} {
  const bits: number[] = [];
  for (const byte of dataCodewords) {
    for (let i = 7; i >= 0; i--) {
      bits.push((byte >> i) & 1);
    }
  }

  let pos = 0;
  const readBits = (count: number): number => {
    let v = 0;
    for (let i = 0; i < count; i++) {
      if (pos >= bits.length) return -1;
      v = (v << 1) | bits[pos++];
    }
    return v;
  };

  const outBytes: number[] = [];
  let encodingMode: Hcc2dDecodeResult['encodingMode'] = 'Byte (UTF-8)';
  let byteCountLength = version <= 9 ? 8 : 16;
  let seenModeCount = 0;
  let lastMode = '';

  const textDecoder = new TextDecoder('utf-8', { fatal: false });

  while (pos + 4 <= bits.length) {
    const modeInd = readBits(4);
    if (modeInd === 0 || modeInd === -1) break; // Terminator

    if (modeInd === 0b0100) {
      // Byte mode (UTF-8 / ISO-8859-1)
      // HCC2D v0.9.0 uses 16-bit character count indicator even for Version 1–9
      const savedPos = pos;
      let count = 0;
      let countBits = version <= 9 ? 8 : 16;

      if (mode !== 'qr') {
        const try16 = readBits(16);
        const remainingBytes16 = Math.floor((bits.length - pos) / 8);
        if (try16 > 0 && try16 <= remainingBytes16) {
          count = try16;
          countBits = 16;
        } else {
          pos = savedPos;
          count = readBits(8);
          countBits = 8;
        }
      } else {
        count = readBits(countBits);
      }

      if (count < 0 || pos + count * 8 > bits.length) break;
      byteCountLength = countBits;
      for (let i = 0; i < count; i++) {
        outBytes.push(readBits(8));
      }
      seenModeCount++;
      lastMode = 'Byte (UTF-8)';
    } else if (modeInd === 0b0010) {
      // Alphanumeric mode
      const countBits = version <= 9 ? 9 : version <= 26 ? 11 : 13;
      const count = readBits(countBits);
      if (count < 0) break;
      let str = '';
      let rem = count;
      while (rem >= 2) {
        const val = readBits(11);
        if (val < 0) break;
        str += ALPHANUMERIC_CHARS[Math.floor(val / 45)] ?? '?';
        str += ALPHANUMERIC_CHARS[val % 45] ?? '?';
        rem -= 2;
      }
      if (rem === 1) {
        const val = readBits(6);
        if (val >= 0) str += ALPHANUMERIC_CHARS[val] ?? '?';
      }
      for (let i = 0; i < str.length; i++) outBytes.push(str.charCodeAt(i));
      seenModeCount++;
      lastMode = 'Alphanumeric';
    } else if (modeInd === 0b0001) {
      // Numeric mode
      const countBits = version <= 9 ? 10 : version <= 26 ? 12 : 14;
      const count = readBits(countBits);
      if (count < 0) break;
      let str = '';
      let rem = count;
      while (rem >= 3) {
        const val = readBits(10);
        if (val < 0) break;
        str += String(val).padStart(3, '0');
        rem -= 3;
      }
      if (rem === 2) {
        const val = readBits(7);
        if (val >= 0) str += String(val).padStart(2, '0');
      } else if (rem === 1) {
        const val = readBits(4);
        if (val >= 0) str += String(val);
      }
      for (let i = 0; i < str.length; i++) outBytes.push(str.charCodeAt(i));
      seenModeCount++;
      lastMode = 'Numeric';
    } else if (modeInd === 0b0111) {
      // ECI Assignment (skip header)
      const b1 = readBits(8);
      if ((b1 & 0x80) === 0) {
        // 1-byte ECI
      } else if ((b1 & 0xc0) === 0x80) {
        readBits(8);
      } else {
        readBits(16);
      }
    } else {
      break;
    }
  }

  if (seenModeCount === 0) {
    // Fallback: return raw non-padding bytes
    const trimmed = [...dataCodewords];
    while (
      trimmed.length > 0 &&
      (trimmed[trimmed.length - 1] === 0xec || trimmed[trimmed.length - 1] === 0x11)
    ) {
      trimmed.pop();
    }
    const rawBytes = new Uint8Array(trimmed);
    return {
      text: textDecoder.decode(rawBytes),
      rawBytes,
      encodingMode: 'Mixed / Raw',
      byteCountLength,
    };
  }

  encodingMode =
    seenModeCount > 1 ? 'Mixed / Raw' : (lastMode as Hcc2dDecodeResult['encodingMode']);
  const rawBytes = new Uint8Array(outBytes);
  return {
    text: textDecoder.decode(rawBytes),
    rawBytes,
    encodingMode,
    byteCountLength,
  };
}

/**
 * Decodes interleaved Reed-Solomon blocks for a given (version, ecc, bpp).
 */
function decodeInterleavedBlocks(
  streamBytes: number[],
  version: number,
  ecc: EccLevel,
  bpp: 1 | 2 | 3,
): {
  dataCodewords: number[];
  rsBlocks: RsBlockReport[];
  totalErrorsCorrected: number;
  allBlocksValid: boolean;
  totalCodewords: number;
  ecCodewords: number;
} {
  const spec = getEcBlockSpec(version, ecc);
  const blockDefs: Array<{ groupIndex: number; dataLen: number; ecLen: number }> = [];

  spec.groups.forEach((g, gi) => {
    const count = g.count * bpp;
    for (let i = 0; i < count; i++) {
      blockDefs.push({ groupIndex: gi, dataLen: g.dataCodewords, ecLen: spec.ecPerBlock });
    }
  });

  const blocks: number[][] = blockDefs.map(() => []);
  const maxDataLen = Math.max(...blockDefs.map((d) => d.dataLen));
  let ptr = 0;

  // De-interleave data codewords
  for (let i = 0; i < maxDataLen; i++) {
    for (let b = 0; b < blockDefs.length; b++) {
      if (i < blockDefs[b].dataLen) {
        blocks[b].push(streamBytes[ptr++] ?? 0);
      }
    }
  }
  // De-interleave EC codewords
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (let b = 0; b < blockDefs.length; b++) {
      blocks[b].push(streamBytes[ptr++] ?? 0);
    }
  }

  const rsBlocks: RsBlockReport[] = [];
  const dataCodewords: number[] = [];
  let totalErrorsCorrected = 0;
  let allBlocksValid = true;
  let ecCodewords = 0;

  for (let b = 0; b < blocks.length; b++) {
    const def = blockDefs[b];
    const res = rsDecode(blocks[b], def.ecLen);
    rsBlocks.push({
      blockIndex: b,
      groupIndex: def.groupIndex,
      dataLen: def.dataLen,
      ecLen: def.ecLen,
      syndromeZerosBefore: res.syndromeZeros,
      errorsCorrected: res.errorsCorrected,
      ok: res.ok,
    });
    if (!res.ok) allBlocksValid = false;
    totalErrorsCorrected += res.errorsCorrected;
    ecCodewords += def.ecLen;
    for (let i = 0; i < def.dataLen; i++) {
      dataCodewords.push(res.corrected[i]);
    }
  }

  return {
    dataCodewords,
    rsBlocks,
    totalErrorsCorrected,
    allBlocksValid,
    totalCodewords: ptr,
    ecCodewords,
  };
}

/**
 * Attempts to decode an already-sampled outerRgb matrix (S×S) given the inner QR geometry.
 */
function decodeFromSampledGrid(
  outerRgb: RgbColor[][],
  outerCoords: Point2D[][],
  hasCppBorder: boolean,
  outerCorners: [Point2D, Point2D, Point2D, Point2D],
  finders: FinderCenter[],
  moduleSizePx: number,
  detectionMethod: 'axis-aligned' | 'homography',
  img: PixelBuffer,
  options: DecodeOptions,
  startTime: number,
): Hcc2dDecodeResult {
  const outerSize = outerRgb.length;
  const offset = hasCppBorder ? 1 : 0;
  const innerSize = outerSize - 2 * offset;
  const version = Math.round((innerSize - 17) / 4);

  if (version < 1 || version > 40 || innerSize !== 4 * version + 17) {
    throw new Error(`Unsupported matrix dimension (${innerSize}×${innerSize}).`);
  }

  const cppInfo = hasCppBorder
    ? analyzeCppBorder(outerRgb)
    : { hasCpp: false, cppSamples: [], distinctColors: 0 };

  // Infer mode (HCC2D4 / HCC2D8 / QR)
  let candidateModes: Hcc2dMode[];
  if (options.forcedMode && options.forcedMode !== 'auto') {
    candidateModes = [options.forcedMode];
  } else if (cppInfo.hasCpp) {
    candidateModes = cppInfo.distinctColors === 8 ? ['hcc2d8', 'hcc2d4'] : ['hcc2d4', 'hcc2d8'];
  } else {
    // Check if the inner encoding region contains chromatic colors
    let chromaCount = 0;
    for (let r = 0; r < innerSize; r++) {
      for (let c = 0; c < innerSize; c++) {
        const p = outerRgb[r + offset][c + offset];
        if (Math.max(p.r, p.g, p.b) - Math.min(p.r, p.g, p.b) > 75) chromaCount++;
      }
    }
    candidateModes = chromaCount > 10 ? ['hcc2d4', 'hcc2d8', 'qr'] : ['qr', 'hcc2d4'];
  }

  // Read monochrome Format Information from inner N×N matrix
  const threshold = options.darkThreshold ?? computeOtsuThreshold(img);
  const readBit = (r: number, c: number) => (isNearBlack(outerRgb[r + offset][c + offset], threshold) ? 1 : 0);

  let fmt1 = 0;
  for (const [r, c] of FORMAT_COORDS_1) {
    fmt1 = (fmt1 << 1) | readBit(r, c);
  }
  let fmt2 = 0;
  for (const [r, c] of getFormatCoords2(innerSize)) {
    fmt2 = (fmt2 << 1) | readBit(r, c);
  }

  const formatInfo = decodeFormatInfo(fmt1, fmt2);
  if (!formatInfo) {
    throw new Error('Could not decode valid QR/HCC2D format information (BCH check failed).');
  }

  const funcMask = buildFunctionMask(version);
  const dataCoords = getDataCoords(version, funcMask);
  const cppCoordSet = new Set(cppInfo.cppSamples.map((s) => `${s.row},${s.col}`));

  const paletteModels: Array<'screen' | 'print'> =
    options.paletteModel === 'screen'
      ? ['screen']
      : options.paletteModel === 'print'
        ? ['print']
        : ['screen', 'print'];

  let bestAttempt: {
    mode: Hcc2dMode;
    bpp: 1 | 2 | 3;
    palette: PaletteEntry[];
    paletteModelUsed: 'screen' | 'print' | 'calibrated';
    maskApplication: 'all-bits' | 'msb-only';
    rs: ReturnType<typeof decodeInterleavedBlocks>;
    colorMatrix: number[][];
  } | null = null;

  for (const mode of candidateModes) {
    const bpp: 1 | 2 | 3 = mode === 'hcc2d8' ? 3 : mode === 'hcc2d4' ? 2 : 1;
    for (const model of paletteModels) {
      const { palette, paletteModelUsed } = buildCalibratedPalette(
        mode,
        model,
        options.useCppCalibration !== false && hasCppBorder,
        cppInfo.cppSamples,
      );

      const colorMatrix: number[][] = Array.from({ length: outerSize }, (_, r) =>
        Array.from({ length: outerSize }, (_, c) => classifyColor(outerRgb[r][c], palette)),
      );

      const maskModes: Array<'all-bits' | 'msb-only'> =
        mode === 'qr' ? ['all-bits'] : ['all-bits', 'msb-only'];

      for (const maskApplication of maskModes) {
        const bits: number[] = [];
        for (const [r, c] of dataCoords) {
          const val = colorMatrix[r + offset][c + offset];
          const m = getMaskBit(formatInfo.mask, r, c);
          for (let bi = bpp - 1; bi >= 0; bi--) {
            let bit = (val >> bi) & 1;
            if (maskApplication === 'all-bits' || bi === bpp - 1) {
              bit ^= m;
            }
            bits.push(bit);
          }
        }
        const streamBytes = bitsToBytes(bits);
        const rs = decodeInterleavedBlocks(streamBytes, version, formatInfo.ecc, bpp);

        if (!bestAttempt || (rs.allBlocksValid && !bestAttempt.rs.allBlocksValid)) {
          bestAttempt = {
            mode,
            bpp,
            palette,
            paletteModelUsed,
            maskApplication,
            rs,
            colorMatrix,
          };
        }
        if (rs.allBlocksValid) break;
      }
      if (bestAttempt?.rs.allBlocksValid) break;
    }
    if (bestAttempt?.rs.allBlocksValid) break;
  }

  if (!bestAttempt) {
    throw new Error('Failed to extract data codewords from the detected symbol.');
  }

  const { mode, bpp, palette, paletteModelUsed, maskApplication, rs, colorMatrix } = bestAttempt;

  // Count data module distribution per palette color and build full inspection grid
  const dataCoordSet = new Set(dataCoords.map(([r, c]) => `${r + offset},${c + offset}`));
  const grid: ModuleSample[][] = [];

  for (let r = 0; r < outerSize; r++) {
    const rowArr: ModuleSample[] = [];
    for (let c = 0; c < outerSize; c++) {
      const colorIndex = colorMatrix[r][c];
      const key = `${r},${c}`;
      const isCpp = cppCoordSet.has(key);
      const ir = r - offset;
      const ic = c - offset;
      const inInner = ir >= 0 && ir < innerSize && ic >= 0 && ic < innerSize;
      const isFunction = inInner ? funcMask[ir][ic] : false;
      const isData = dataCoordSet.has(key);
      const m = inInner && isData ? getMaskBit(formatInfo.mask, ir, ic) : 0;

      if (isData && palette[colorIndex]) {
        palette[colorIndex].dataModules++;
      }

      let unmaskedBits = '';
      for (let bi = bpp - 1; bi >= 0; bi--) {
        let bit = (colorIndex >> bi) & 1;
        if (isData && (maskApplication === 'all-bits' || bi === bpp - 1)) {
          bit ^= m;
        }
        unmaskedBits += bit;
      }

      rowArr.push({
        row: r,
        col: c,
        imageX: outerCoords[r][c].x,
        imageY: outerCoords[r][c].y,
        rgb: outerRgb[r][c],
        colorIndex,
        isCpp,
        isFunction,
        isQuietOrSeparator: !inInner && !isCpp,
        maskBit: m,
        unmaskedBits,
      });
    }
    grid.push(rowArr);
  }

  const payload = parsePayloadBitstream(rs.dataCodewords, version, mode);
  const modeLabel =
    mode === 'hcc2d8'
      ? 'HCC2D8 (8-color)'
      : mode === 'hcc2d4'
        ? 'HCC2D4 (4-color)'
        : 'QR Code (2-color)';

  return {
    mode,
    modeLabel,
    version,
    bitsPerModule: bpp,
    innerSize,
    outerSize,
    hasCppBorder,
    ecc: formatInfo.ecc,
    mask: formatInfo.mask,
    formatHammingDistance: formatInfo.hammingDistance,
    formatCopyUsed: formatInfo.copyIndex,
    encodingMode: payload.encodingMode,
    byteCountLength: payload.byteCountLength,
    text: payload.text,
    rawBytes: payload.rawBytes,
    dataCodewords: rs.dataCodewords,
    totalCodewords: rs.totalCodewords,
    ecCodewords: rs.ecCodewords,
    rsBlocks: rs.rsBlocks,
    totalErrorsCorrected: rs.totalErrorsCorrected,
    allBlocksValid: rs.allBlocksValid,
    palette,
    paletteModelUsed,
    finders,
    outerCorners,
    grid,
    moduleSizePx,
    detectionMethod,
    decodeTimeMs: Math.round((performance.now() - startTime) * 10) / 10,
    maskApplication,
    cppSamplesTotal: cppInfo.cppSamples.length,
    imageWidth: img.width,
    imageHeight: img.height,
  };
}

/**
 * Main entry point: decodes an HCC2D4, HCC2D8, or QR symbol from raw RGBA image pixels.
 */
export function decodeHcc2dFromPixels(
  img: PixelBuffer,
  options: DecodeOptions = {},
): Hcc2dDecodeResult {
  const startTime = performance.now();

  if (!img.data || img.width < 21 || img.height < 21) {
    throw new Error('Image is too small to contain a valid HCC2D or QR symbol.');
  }

  // Path 1: Fast exact axis-aligned detector for crisp digital PNG/WebP renders
  const aligned = detectAxisAlignedGrid(img);
  if (aligned) {
    const { minX, minY, outerSize, moduleSize } = aligned;
    const radius = moduleSize >= 6 ? 1 : 0;

    const sampleFull = (size: number, ox: number, oy: number) => {
      const rgb: RgbColor[][] = [];
      const coords: Point2D[][] = [];
      for (let r = 0; r < size; r++) {
        const rgbRow: RgbColor[] = [];
        const cRow: Point2D[] = [];
        for (let c = 0; c < size; c++) {
          const px = ox + (c + 0.5) * moduleSize;
          const py = oy + (r + 0.5) * moduleSize;
          rgbRow.push(sampleRegionRgb(img, px, py, radius));
          cRow.push({ x: px, y: py });
        }
        rgb.push(rgbRow);
        coords.push(cRow);
      }
      return { rgb, coords };
    };

    const { rgb: outerRgb, coords: outerCoords } = sampleFull(outerSize, minX, minY);
    const hasCppAttempt =
      (outerSize - 19) % 4 === 0 && outerSize >= 23
        ? analyzeCppBorder(outerRgb).hasCpp
        : false;

    const innerOff = hasCppAttempt ? 1 : 0;
    const innerSize = outerSize - 2 * innerOff;
    const finders: FinderCenter[] = [
      {
        x: minX + (innerOff + 3.5) * moduleSize,
        y: minY + (innerOff + 3.5) * moduleSize,
        moduleSize,
        role: 'TL',
      },
      {
        x: minX + (innerOff + innerSize - 3.5) * moduleSize,
        y: minY + (innerOff + 3.5) * moduleSize,
        moduleSize,
        role: 'TR',
      },
      {
        x: minX + (innerOff + 3.5) * moduleSize,
        y: minY + (innerOff + innerSize - 3.5) * moduleSize,
        moduleSize,
        role: 'BL',
      },
    ];
    const outerCorners: [Point2D, Point2D, Point2D, Point2D] = [
      { x: minX, y: minY },
      { x: minX + outerSize * moduleSize, y: minY },
      { x: minX + outerSize * moduleSize, y: minY + outerSize * moduleSize },
      { x: minX, y: minY + outerSize * moduleSize },
    ];

    try {
      return decodeFromSampledGrid(
        outerRgb,
        outerCoords,
        hasCppAttempt,
        outerCorners,
        finders,
        moduleSize,
        'axis-aligned',
        img,
        options,
        startTime,
      );
    } catch {
      // Fall through to finder-based homography path
    }
  }

  // Path 2: Robust finder-pattern detection + 2D homography rectification (handles photos, rotation, skew)
  const threshold = options.darkThreshold ?? computeOtsuThreshold(img);
  const finders = detectFinderPatterns(img, threshold);
  if (!finders) {
    throw new Error(
      'No HCC2D or QR finder patterns detected. Ensure all three corner squares are clearly visible and well lit.',
    );
  }

  const [tl, tr, bl] = finders;
  const distTop = Math.hypot(tr.x - tl.x, tr.y - tl.y);
  const distLeft = Math.hypot(bl.x - tl.x, bl.y - tl.y);
  const avgMod = (tl.moduleSize + tr.moduleSize + bl.moduleSize) / 3;

  // Distance between finder centers is (innerSize - 7) modules
  const rawInner = Math.round(((distTop + distLeft) / 2) / avgMod) + 7;
  const versionEst = Math.max(1, Math.min(40, Math.round((rawInner - 17) / 4)));
  const innerSize = 4 * versionEst + 17;
  const estBr: Point2D = { x: tr.x + bl.x - tl.x, y: tr.y + bl.y - tl.y };

  // Build homography mapping module coordinates (in inner N×N space) -> image pixels
  const srcQuad: [Point2D, Point2D, Point2D, Point2D] = [
    { x: 3.5, y: 3.5 },
    { x: innerSize - 3.5, y: 3.5 },
    { x: innerSize - 3.5, y: innerSize - 3.5 },
    { x: 3.5, y: innerSize - 3.5 },
  ];
  const dstQuad: [Point2D, Point2D, Point2D, Point2D] = [
    { x: tl.x, y: tl.y },
    { x: tr.x, y: tr.y },
    estBr,
    { x: bl.x, y: bl.y },
  ];
  const H = computeHomography(srcQuad, dstQuad);
  if (!H) {
    throw new Error('Could not compute projective transform for the detected finder patterns.');
  }

  // Sample outer (innerSize + 2) grid (indices -1..innerSize) to test for CPP border
  const outerSize = innerSize + 2;
  const sampleRadius = avgMod >= 6 ? 1 : 0;
  const outerRgb: RgbColor[][] = [];
  const outerCoords: Point2D[][] = [];
  for (let r = 0; r < outerSize; r++) {
    const rgbRow: RgbColor[] = [];
    const cRow: Point2D[] = [];
    for (let c = 0; c < outerSize; c++) {
      const pt = projectPoint(H, c - 0.5, r - 0.5);
      rgbRow.push(sampleRegionRgb(img, pt.x, pt.y, sampleRadius));
      cRow.push(pt);
    }
    outerRgb.push(rgbRow);
    outerCoords.push(cRow);
  }

  const hasCpp = analyzeCppBorder(outerRgb).hasCpp;
  if (hasCpp) {
    const corners: [Point2D, Point2D, Point2D, Point2D] = [
      projectPoint(H, -1, -1),
      projectPoint(H, innerSize + 1, -1),
      projectPoint(H, innerSize + 1, innerSize + 1),
      projectPoint(H, -1, innerSize + 1),
    ];
    return decodeFromSampledGrid(
      outerRgb,
      outerCoords,
      true,
      corners,
      finders,
      avgMod,
      'homography',
      img,
      options,
      startTime,
    );
  }

  // No CPP border: trim to inner N×N grid
  const innerRgb = outerRgb.slice(1, outerSize - 1).map((row) => row.slice(1, outerSize - 1));
  const innerCoords = outerCoords.slice(1, outerSize - 1).map((row) => row.slice(1, outerSize - 1));
  const corners: [Point2D, Point2D, Point2D, Point2D] = [
    projectPoint(H, 0, 0),
    projectPoint(H, innerSize, 0),
    projectPoint(H, innerSize, innerSize),
    projectPoint(H, 0, innerSize),
  ];

  return decodeFromSampledGrid(
    innerRgb,
    innerCoords,
    false,
    corners,
    finders,
    avgMod,
    'homography',
    img,
    options,
    startTime,
  );
}
