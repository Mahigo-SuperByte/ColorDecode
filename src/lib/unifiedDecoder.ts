/**
 * Unified auto-detecting color matrix decoder.
 * Dispatches between ISO/IEC 23634 JAB Code and HCC2D4 / HCC2D8 / QR decoders.
 */

import {
  decodeHcc2dFromPixels,
  type DecodeOptions,
  type Hcc2dDecodeResult,
  type PixelBuffer,
} from './hcc2dDecoder';
import { decodeJabCodeFromPixels } from './jabcodeDecoder';

export function decodeColorBarcode(
  img: PixelBuffer,
  options: DecodeOptions = {},
): Hcc2dDecodeResult {
  const mode = options.forcedMode ?? 'auto';

  if (mode === 'jabcode') {
    return decodeJabCodeFromPixels(img);
  }

  if (mode === 'hcc2d4' || mode === 'hcc2d8' || mode === 'qr') {
    const res = decodeHcc2dFromPixels(img, options);
    return { ...res, errorCorrectionSystem: 'Reed-Solomon' };
  }

  // Auto mode: try JAB Code first (fast exact 4-corner cyan/yellow core check)
  try {
    return decodeJabCodeFromPixels(img);
  } catch (jabErr) {
    try {
      const res = decodeHcc2dFromPixels(img, { ...options, forcedMode: 'auto' });
      return { ...res, errorCorrectionSystem: 'Reed-Solomon' };
    } catch (hccErr) {
      const hccMsg = hccErr instanceof Error ? hccErr.message : String(hccErr);
      const jabMsg = jabErr instanceof Error ? jabErr.message : String(jabErr);
      throw new Error(
        `No supported HCC2D, JAB Code, or QR symbol detected. (${hccMsg} / ${jabMsg})`,
      );
    }
  }
}
