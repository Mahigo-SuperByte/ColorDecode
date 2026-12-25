import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import zlib from 'node:zlib';
import type { PixelBuffer } from './hcc2dDecoder';
import { decodeJabCodeFromPixels } from './jabcodeDecoder';
import { decodeColorBarcode } from './unifiedDecoder';

/**
 * Minimal pure-Node PNG reader supporting RGB (type 2), RGBA (type 6), and indexed (type 3).
 */
function readPng(filePath: string): PixelBuffer {
  const buf = fs.readFileSync(filePath);
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  assert.ok(buf.subarray(0, 8).equals(sig), 'Invalid PNG signature');

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let palette: Buffer | null = null;
  const idatChunks: Buffer[] = [];

  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const chunk = buf.subarray(offset + 8, offset + 8 + length);
    offset += 12 + length;

    if (type === 'IHDR') {
      width = chunk.readUInt32BE(0);
      height = chunk.readUInt32BE(4);
      bitDepth = chunk[8];
      colorType = chunk[9];
    } else if (type === 'PLTE') {
      palette = chunk;
    } else if (type === 'IDAT') {
      idatChunks.push(chunk);
    } else if (type === 'IEND') {
      break;
    }
  }

  assert.equal(bitDepth, 8, 'Only 8-bit PNG supported in test helper');
  const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : colorType === 3 ? 1 : 0;
  assert.ok(bpp > 0, `Unsupported colorType ${colorType}`);

  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const stride = width * bpp;
  const pixels = Buffer.alloc(height * stride);

  const paeth = (a: number, b: number, c: number) => {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    if (pa <= pb && pa <= pc) return a;
    if (pb <= pc) return b;
    return c;
  };

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const rowStart = y * (stride + 1) + 1;
    const outStart = y * stride;
    for (let x = 0; x < stride; x++) {
      const val = raw[rowStart + x];
      const left = x >= bpp ? pixels[outStart + x - bpp] : 0;
      const up = y > 0 ? pixels[outStart - stride + x] : 0;
      const upLeft = y > 0 && x >= bpp ? pixels[outStart - stride + x - bpp] : 0;
      let recon = val;
      if (filter === 1) recon = (val + left) & 0xff;
      else if (filter === 2) recon = (val + up) & 0xff;
      else if (filter === 3) recon = (val + Math.floor((left + up) / 2)) & 0xff;
      else if (filter === 4) recon = (val + paeth(left, up, upLeft)) & 0xff;
      pixels[outStart + x] = recon;
    }
  }

  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    if (colorType === 6) {
      rgba[i * 4] = pixels[i * 4];
      rgba[i * 4 + 1] = pixels[i * 4 + 1];
      rgba[i * 4 + 2] = pixels[i * 4 + 2];
      rgba[i * 4 + 3] = pixels[i * 4 + 3];
    } else if (colorType === 2) {
      rgba[i * 4] = pixels[i * 3];
      rgba[i * 4 + 1] = pixels[i * 3 + 1];
      rgba[i * 4 + 2] = pixels[i * 3 + 2];
      rgba[i * 4 + 3] = 255;
    } else if (colorType === 3 && palette) {
      const idx = pixels[i] * 3;
      rgba[i * 4] = palette[idx];
      rgba[i * 4 + 1] = palette[idx + 1];
      rgba[i * 4 + 2] = palette[idx + 2];
      rgba[i * 4 + 3] = 255;
    }
  }

  return { data: rgba, width, height };
}

test('JAB Code decoder reads the user-supplied JAB Code example', () => {
  const samplePath = path.resolve('public/assets/aistudio/jabcode_1d1e040d.png');
  const img = readPng(samplePath);
  const result = decodeJabCodeFromPixels(img);

  assert.equal(result.mode, 'jabcode');
  assert.equal(result.errorCorrectionSystem, 'LDPC');
  assert.equal(result.version, 1);
  assert.equal(result.outerSize, 21);
  assert.equal(result.bitsPerModule, 3);
  assert.equal(result.ecc, '4/9');
  assert.equal(result.mask, 7);
  assert.equal(result.allBlocksValid, true);
  assert.equal(result.totalErrorsCorrected, 0);
  assert.equal(result.text, 'Mahigo');
});

test('Unified decoder auto-detects both JAB Code and HCC2D4 samples', () => {
  const jabImg = readPng(path.resolve('public/assets/aistudio/jabcode_1d1e040d.png'));
  const jabRes = decodeColorBarcode(jabImg, { forcedMode: 'auto' });
  assert.equal(jabRes.mode, 'jabcode');
  assert.equal(jabRes.allBlocksValid, true);
  assert.equal(jabRes.text, 'Mahigo');

  const hccImg = readPng(path.resolve('public/assets/aistudio/hcc2d4_10382fd9bd223173_4571ca97.png'));
  const hccRes = decodeColorBarcode(hccImg, { forcedMode: 'auto' });
  assert.equal(hccRes.mode, 'hcc2d4');
  assert.equal(hccRes.allBlocksValid, true);
  assert.equal(hccRes.text, "I'm A Fuchsia\nHEHEHEHEHE FUCHSIA IS HERE\nVMSFGCAV");
});
