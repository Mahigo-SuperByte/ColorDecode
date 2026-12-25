/**
 * Reed-Solomon error correction decoder over GF(2^8) with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11D).
 * Implements syndrome computation, Berlekamp-Massey key equation solver, Chien search, and Forney's algorithm.
 */

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) {
      x ^= 0x11d;
    }
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

export function gfAdd(a: number, b: number): number {
  return a ^ b;
}

export function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

export function gfDiv(a: number, b: number): number {
  if (b === 0) throw new Error('GF(256) division by zero');
  if (a === 0) return 0;
  return GF_EXP[(GF_LOG[a] - GF_LOG[b] + 255) % 255];
}

export function gfInv(a: number): number {
  if (a === 0) throw new Error('GF(256) inverse of zero');
  return GF_EXP[255 - GF_LOG[a]];
}

export function gfPow(a: number, power: number): number {
  if (power === 0) return 1;
  if (a === 0) return 0;
  return GF_EXP[(GF_LOG[a] * power) % 255];
}

function polyScale(p: number[], x: number): number[] {
  return p.map((c) => gfMul(c, x));
}

function polyAdd(p: number[], q: number[]): number[] {
  const len = Math.max(p.length, q.length);
  const res = new Array<number>(len).fill(0);
  for (let i = 0; i < p.length; i++) res[i + len - p.length] = p[i];
  for (let i = 0; i < q.length; i++) res[i + len - q.length] ^= q[i];
  return res;
}

function polyMul(p: number[], q: number[]): number[] {
  const res = new Array<number>(p.length + q.length - 1).fill(0);
  for (let j = 0; j < q.length; j++) {
    for (let i = 0; i < p.length; i++) {
      res[i + j] ^= gfMul(p[i], q[j]);
    }
  }
  return res;
}

function polyEval(p: number[], x: number): number {
  let y = p[0];
  for (let i = 1; i < p.length; i++) {
    y = gfMul(y, x) ^ p[i];
  }
  return y;
}

export function rsGeneratorPoly(ecLen: number): number[] {
  let g = [1];
  for (let i = 0; i < ecLen; i++) {
    g = polyMul(g, [1, GF_EXP[i]]);
  }
  return g;
}

export function rsEncode(data: ReadonlyArray<number>, ecLen: number): number[] {
  const gen = rsGeneratorPoly(ecLen);
  const msg = [...data, ...new Array<number>(ecLen).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const coef = msg[i];
    if (coef !== 0) {
      for (let j = 1; j < gen.length; j++) {
        msg[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return msg.slice(data.length);
}

export function rsSyndromes(codeword: ReadonlyArray<number>, ecLen: number): number[] {
  const synd = new Array<number>(ecLen).fill(0);
  for (let i = 0; i < ecLen; i++) {
    synd[i] = polyEval(codeword as number[], GF_EXP[i]);
  }
  return synd;
}

export interface RsDecodeResult {
  ok: boolean;
  corrected: number[];
  errorsCorrected: number;
  syndromeZeros: number;
  ecLen: number;
}

/**
 * Decodes and repairs a single Reed-Solomon block in GF(2^8).
 * Capable of repairing up to floor(ecLen / 2) byte errors.
 */
export function rsDecode(received: ReadonlyArray<number>, ecLen: number): RsDecodeResult {
  const msg = Array.from(received);
  const n = msg.length;
  const synd = rsSyndromes(msg, ecLen);
  const syndromeZeros = synd.filter((s) => s === 0).length;

  if (syndromeZeros === ecLen) {
    return { ok: true, corrected: msg, errorsCorrected: 0, syndromeZeros, ecLen };
  }

  // Berlekamp-Massey algorithm (ascending degree stored reversed: index len-1 is constant term 1)
  let errLoc = [1];
  let oldLoc = [1];
  for (let i = 0; i < ecLen; i++) {
    let delta = synd[i];
    for (let j = 1; j < errLoc.length; j++) {
      delta ^= gfMul(errLoc[errLoc.length - 1 - j], synd[i - j]);
    }
    oldLoc.push(0);
    if (delta !== 0) {
      if (oldLoc.length > errLoc.length) {
        const newLoc = polyScale(oldLoc, delta);
        oldLoc = polyScale(errLoc, gfInv(delta));
        errLoc = newLoc;
      }
      errLoc = polyAdd(errLoc, polyScale(oldLoc, delta));
    }
  }

  // Strip leading zeros
  while (errLoc.length > 0 && errLoc[0] === 0) errLoc.shift();
  const numErrors = errLoc.length - 1;
  if (numErrors <= 0 || numErrors * 2 > ecLen) {
    return { ok: false, corrected: msg, errorsCorrected: 0, syndromeZeros, ecLen };
  }

  // Chien search: find positions p (0 = leftmost MSB) where Λ(X_p^-1) = 0, with X_p = α^(n - 1 - p)
  const errPos: number[] = [];
  for (let p = 0; p < n; p++) {
    const expIdx = n - 1 - p;
    const xInv = GF_EXP[(255 - (expIdx % 255)) % 255];
    if (polyEval(errLoc, xInv) === 0) {
      errPos.push(p);
    }
  }
  if (errPos.length !== numErrors) {
    return { ok: false, corrected: msg, errorsCorrected: 0, syndromeZeros, ecLen };
  }

  // Compute error evaluator polynomial Ω(x) = S(x) * Λ(x) mod x^ecLen
  // Both syndRev and errLoc are stored highest-degree-first
  const syndRev = [...synd].reverse();
  const prod = polyMul(syndRev, errLoc);
  const errEval = prod.slice(prod.length - ecLen);

  // Build locator values X_k = α^(n - 1 - pos_k)
  const X: number[] = errPos.map((p) => GF_EXP[n - 1 - p]);

  for (let i = 0; i < errPos.length; i++) {
    const Xi = X[i];
    const XiInv = gfInv(Xi);
    let errLocPrime = 1;
    for (let j = 0; j < X.length; j++) {
      if (i !== j) {
        errLocPrime = gfMul(errLocPrime, 1 ^ gfMul(XiInv, X[j]));
      }
    }
    if (errLocPrime === 0) {
      return { ok: false, corrected: msg, errorsCorrected: 0, syndromeZeros, ecLen };
    }
    // Forney magnitude formula with first consecutive root fcr = 0:
    // Λ'(X_k^-1) = X_k * ∏_{j≠k}(1 ⊕ X_j X_k^-1), so e_k = Ω(X_k^-1) / ∏_{j≠k}(1 ⊕ X_j X_k^-1)
    const y = polyEval(errEval, XiInv);
    const magnitude = gfDiv(y, errLocPrime);
    msg[errPos[i]] ^= magnitude;
  }

  // Verify corrected codeword has zero syndromes
  const check = rsSyndromes(msg, ecLen);
  const zerosAfter = check.filter((s) => s === 0).length;
  if (zerosAfter !== ecLen) {
    return { ok: false, corrected: Array.from(received), errorsCorrected: 0, syndromeZeros, ecLen };
  }

  return {
    ok: true,
    corrected: msg,
    errorsCorrected: numErrors,
    syndromeZeros,
    ecLen,
  };
}
