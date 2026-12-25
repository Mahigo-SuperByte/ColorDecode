import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { decodeHcc2dFromPixels, type PixelBuffer } from './hcc2dDecoder';
import { computeHomography, projectPoint } from './homography';
import { decodeFormatInfo, encodeFormatBits } from './qrTables';
import { gfDiv, gfInv, gfMul, rsDecode, rsEncode } from './reedSolomon';

/**
 * Minimal PNG decoder (supports 8-bit RGB, RGBA, and indexed PLTE) so unit tests
 * can run directly against the user's attached PNG asset in Node without native deps.
 */
function readPngToRgba(filePath: string): PixelBuffer {
  const buf = fs.readFileSync(filePath);
  let pos = 8;
  let width = 0;
  let height = 0;
  let colorType = 0;
  const plte: Array<[number, number, number]> = [];
  const idats: Buffer[] = [];

  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      colorType = data[9];
    } else if (type === 'PLTE') {
      for (let i = 0; i < data.length; i += 3) {
        plte.push([data[i], data[i + 1], data[i + 2]]);
      }
    } else if (type === 'IDAT') {
      idats.push(data);
    }
    pos += 12 + len;
  }

  const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : 1;
  const stride = width * bpp;
  const raw = zlib.inflateSync(Buffer.concat(idats));
  const pixels = Buffer.alloc(height * stride);

  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)];
    const row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? pixels[y * stride + x - bpp] : 0;
      const b = y > 0 ? pixels[(y - 1) * stride + x] : 0;
      const c = x >= bpp && y > 0 ? pixels[(y - 1) * stride + x - bpp] : 0;
      let val = row[x];
      if (f === 1) val = (val + a) & 255;
      else if (f === 2) val = (val + b) & 255;
      else if (f === 3) val = (val + Math.floor((a + b) / 2)) & 255;
      else if (f === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        val = (val + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
      }
      pixels[y * stride + x] = val;
    }
  }

  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const out = (y * width + x) * 4;
      const src = y * stride + x * bpp;
      if (colorType === 3) {
        const rgb = plte[pixels[src]] ?? [255, 255, 255];
        rgba[out] = rgb[0];
        rgba[out + 1] = rgb[1];
        rgba[out + 2] = rgb[2];
        rgba[out + 3] = 255;
      } else if (colorType === 2) {
        rgba[out] = pixels[src];
        rgba[out + 1] = pixels[src + 1];
        rgba[out + 2] = pixels[src + 2];
        rgba[out + 3] = 255;
      } else {
        rgba[out] = pixels[src];
        rgba[out + 1] = pixels[src + 1];
        rgba[out + 2] = pixels[src + 2];
        rgba[out + 3] = pixels[src + 3];
      }
    }
  }

  return { data: rgba, width, height };
}

test('GF(256) multiplication and inversion identities hold', () => {
  for (let a = 1; a < 256; a += 17) {
    assert.equal(gfMul(a, gfInv(a)), 1);
    assert.equal(gfDiv(gfMul(a, 73), 73), a);
  }
});

test('Reed-Solomon corrects up to floor(ecLen/2) byte errors', () => {
  const data = [0x40, 0x03, 0x14, 0x92, 0x76, 0xd2, 0x04, 0x12, 0x04, 0x67, 0x56, 0x36, 0x87, 0x36, 0x96, 0x10, 0xa4];
  const ec = rsEncode(data, 18);
  const codeword = [...data, ...ec];

  // Clean decode
  const clean = rsDecode(codeword, 18);
  assert.equal(clean.ok, true);
  assert.equal(clean.errorsCorrected, 0);

  // Inject 9 errors (maximum correctable for ecLen = 18)
  const corrupted = [...codeword];
  const positions = [0, 3, 7, 11, 15, 19, 23, 28, 34];
  for (const p of positions) {
    corrupted[p] ^= 0x5a;
  }
  const repaired = rsDecode(corrupted, 18);
  assert.equal(repaired.ok, true);
  assert.equal(repaired.errorsCorrected, 9);
  assert.deepEqual(repaired.corrected, codeword);

  // 10 errors must fail cleanly
  corrupted[2] ^= 0xff;
  const unrecoverable = rsDecode(corrupted, 18);
  assert.equal(unrecoverable.ok, false);
});

test('Format info BCH(15,5) corrects bit errors', () => {
  // ECC Q (11), mask 0 (000) -> 11000
  const encoded = encodeFormatBits(0b11000);
  const flipped = encoded ^ 0b000010010000010; // 3 bit errors
  const decoded = decodeFormatInfo(flipped, 0);
  assert.ok(decoded);
  assert.equal(decoded.ecc, 'Q');
  assert.equal(decoded.mask, 0);
  assert.equal(decoded.hammingDistance, 3);
});

test('Homography solver maps quad corners accurately', () => {
  const src = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 100 },
    { x: 0, y: 100 },
  ] as const;
  const dst = [
    { x: 20, y: 10 },
    { x: 140, y: 25 },
    { x: 125, y: 150 },
    { x: 5, y: 120 },
  ] as const;
  const H = computeHomography(src, dst);
  assert.ok(H);
  for (let i = 0; i < 4; i++) {
    const p = projectPoint(H, src[i].x, src[i].y);
    assert.ok(Math.abs(p.x - dst[i].x) < 1e-6);
    assert.ok(Math.abs(p.y - dst[i].y) < 1e-6);
  }
});

test('Decodes the user-provided HCC2D4 PNG image with zero errors', () => {
  const img = readPngToRgba('public/assets/aistudio/hcc2d4_10382fd9bd223173_4571ca97.png');
  const result = decodeHcc2dFromPixels(img);

  assert.equal(result.mode, 'hcc2d4');
  assert.equal(result.version, 3);
  assert.equal(result.innerSize, 29);
  assert.equal(result.outerSize, 31);
  assert.equal(result.hasCppBorder, true);
  assert.equal(result.ecc, 'Q');
  assert.equal(result.mask, 0);
  assert.equal(result.allBlocksValid, true);
  assert.equal(result.rsBlocks.length, 4);
  assert.equal(result.totalErrorsCorrected, 0);
  assert.equal(result.paletteModelUsed, 'calibrated');
  assert.equal(result.rawBytes.length, 49);
  assert.equal(result.text, "I'm A Fuchsia\nHEHEHEHEHE FUCHSIA IS HERE\nVMSFGCAV");
});

test('Decodes color-shifted HCC2D4 image via CPP calibration and homography fallback', () => {
  const img = readPngToRgba('public/assets/aistudio/hcc2d4_10382fd9bd223173_4571ca97.png');
  const shifted = new Uint8ClampedArray(img.data.length);

  // Apply warm ambient lighting tint + slight contrast reduction to simulate a camera photo
  for (let i = 0; i < img.data.length; i += 4) {
    shifted[i] = Math.min(255, Math.round(img.data[i] * 0.85 + 28)); // warm red boost
    shifted[i + 1] = Math.min(255, Math.round(img.data[i + 1] * 0.80 + 20));
    shifted[i + 2] = Math.min(255, Math.round(img.data[i + 2] * 0.72 + 15)); // cool blue drop
    shifted[i + 3] = 255;
  }

  const result = decodeHcc2dFromPixels({ data: shifted, width: img.width, height: img.height });
  assert.equal(result.allBlocksValid, true);
  assert.equal(result.paletteModelUsed, 'calibrated');
  assert.equal(result.text, "I'm A Fuchsia\nHEHEHEHEHE FUCHSIA IS HERE\nVMSFGCAV");
});

test('Rejects blank or non-barcode images with a helpful error', () => {
  const blank = new Uint8ClampedArray(200 * 200 * 4).fill(255);
  assert.throws(
    () => decodeHcc2dFromPixels({ data: blank, width: 200, height: 200 }),
    /No HCC2D or QR finder patterns detected/,
  );
});
