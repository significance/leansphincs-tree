import { shake256 } from "@noble/hashes/sha3.js";
import { concatBytes as join, bytesToHex as hex } from "@noble/hashes/utils.js";
import { selectLeaf } from "./scheme";

// The kept top tree leaves 2^20 hypertree leaves. Matching one chosen leaf
// would take about a million messages. Any two messages share a leaf after
// about sqrt(pi / 2 * 2^20), roughly 1,300. That gap is the birthday paradox.
export const KEPT_LEAVES = 2 ** 20;
export const EXPECTED = Math.round(Math.sqrt((Math.PI / 2) * KEPT_LEAVES));
const word = (n) => Uint8Array.of(n >>> 24, n >>> 16, n >>> 8, n);
export const candidate = (seed, n) =>
  shake256(join(seed, word(n)), { dkLen: 40 });

// Draw 40-byte messages from the seed until two land on one hypertree leaf.
export function findClash(key, seed, progress, limit = 2 ** 16) {
  const seen = new Map();
  for (let n = 0; n < limit; n++) {
    const message = candidate(seed, n);
    const { index } = selectLeaf(key, message);
    const earlier = seen.get(index);
    if (earlier)
      return { index, pair: [hex(earlier), hex(message)], searched: n + 1 };
    seen.set(index, message);
    if (progress && n % 64 === 63) progress(n + 1);
  }
  return null;
}
