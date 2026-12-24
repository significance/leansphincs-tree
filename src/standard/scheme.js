// Educational implementation of ethereum/lean-sphincs, f563f22, Standard profile.
// Fixed public test seed only. Never use this demo key for real messages.
import { keccak_256, shake256 } from "@noble/hashes/sha3.js";
import {
  concatBytes as join,
  utf8ToBytes,
  bytesToHex as hex,
} from "@noble/hashes/utils.js";
const N = 20,
  heights = [5, 5, 20],
  keptHeight = 10;
const frame = join(Uint8Array.of(0, 18), utf8ToBytes("leanSPHINCS:160-v1"));
const demoSeed = new Uint8Array(32);
const word = (n) => Uint8Array.of(n >>> 24, n >>> 16, n >>> 8, n);
function address(layer, tree, type, leaf = 0, a = 0, b = 0) {
  const out = new Uint8Array(22),
    view = new DataView(out.buffer);
  out[0] = layer;
  view.setUint32(5, tree);
  out[9] = type;
  view.setUint32(10, leaf);
  view.setUint32(14, a);
  view.setUint32(18, b);
  return out;
}
const hash = (p, addr, ...parts) =>
  keccak_256(join(p, addr, ...parts)).slice(0, N);
const chunks = (bytes, size = N) =>
  Array.from({ length: bytes.length / size }, (_, i) =>
    bytes.subarray(i * size, (i + 1) * size),
  );
const derive = (p, addr, count) =>
  chunks(shake256(join(p, addr, demoSeed), { dkLen: count * N }));
const parent =
  (p, l, t) =>
  (z, i, ...parts) =>
    hash(p, address(l, t, 2, 0, z, i), ...parts);
const forsNode =
  (p, t, f, c) =>
  (z, i, ...parts) =>
    hash(p, address(0, t, 3, f, z, (c << (10 - z)) + i), ...parts);
function merkle(leaves, node) {
  const levels = [leaves];
  while (leaves.length > 1) {
    const lower = leaves;
    leaves = Array.from({ length: lower.length / 2 }, (_, i) =>
      node(levels.length, i, lower[2 * i], lower[2 * i + 1]),
    );
    levels.push(leaves);
  }
  return levels;
}
const siblings = (levels, i) =>
  levels.slice(0, -1).map((row, z) => row[(i >>> z) ^ 1]);
const root = (levels) => levels.at(-1)[0];
function chain(p, l, t, f, i, value, start, end) {
  for (let j = start; j < end; j++)
    value = hash(p, address(l, t, 0, f, i, j), value);
  return value;
}
const starts = (p, l, t, f) => derive(p, address(l, t, 5, f), 40);
const compress = (p, l, t, f, ends) => hash(p, address(l, t, 1, f), ...ends);
function treeLevels(p, l, t, height, progress) {
  const leaves = Array.from({ length: 2 ** height }, (_, f) => {
    if (progress && f % 32 === 0) progress(f);
    const ends = starts(p, l, t, f).map((v, i) =>
      chain(p, l, t, f, i, v, 0, 15),
    );
    return compress(p, l, t, f, ends);
  });
  return merkle(leaves, parent(p, l, t));
}
// Public seed and PRF key. Cheap: the slow part of the key is the top tree.
export function demoMaterial() {
  const input = join(
    utf8ToBytes("leanSPHINCS"),
    new Uint8Array(8),
    Uint8Array.of(keptHeight),
    address(0, 0, 9),
    demoSeed,
  );
  const material = shake256(input, { dkLen: 52 });
  return { p: material.slice(0, N), prf: material.slice(N) };
}
export function demoKey(progress) {
  const { p, prf } = demoMaterial();
  const top = treeLevels(p, 2, 0, keptHeight, progress);
  const upper = derive(p, address(2, 0, 8), heights[2] - keptHeight);
  const topRoot = upper.reduce(
    (v, s, i) => parent(p, 2, 0)(keptHeight + 1 + i, 0, v, s),
    root(top),
  );
  return { p, prf, top, upper, pk: join(p, topRoot) };
}
function route(pk, m, r) {
  const digest = keccak_256(join(r, pk, frame, m));
  const view = new DataView(digest.buffer, digest.byteOffset);
  const index = ((view.getUint32(22) & 0x1ffffff) << 5) | (digest[26] & 31);
  const fors = Array.from(
    { length: 17 },
    (_, i) =>
      (view.getUint16(Math.floor((i * 10) / 8)) >>> (6 - ((i * 10) % 8))) &
      1023,
  );
  return { index, fors, digest: hex(digest) };
}
function positions(index) {
  return heights.map((height) => {
    const leaf = index % 2 ** height;
    index >>>= height;
    return { tree: index, leaf, height };
  });
}
function digits(p, l, t, f, input, counter) {
  const bytes = keccak_256(join(p, address(l, t, 7, f), input, counter));
  return [...bytes.slice(0, N)].flatMap((x) => [x >>> 4, x & 15]);
}
const correctSum = (d) => d.reduce((a, b) => a + b, 0) === 375;
// Grind the randomizer until the hypertree leaf falls inside the kept top tree.
// Needs only the public key and the PRF key, so a leaf search can skip signing.
export function selectLeaf({ p, prf, pk }, message) {
  if (message.length !== 40) throw Error("Expected 40 bytes");
  const r = keccak_256(join(prf, p, frame, message)).slice(0, N);
  for (let attempt = 0; attempt < 2 ** 32; attempt++) {
    const selected = route(pk, message, r);
    if (selected.index >>> 10 < 2 ** keptHeight) return { r, ...selected };
    // Increment the 20-byte big-endian randomizer, carrying across 0xff.
    for (let j = N - 1; j >= 0; j--) {
      r[j]++;
      if (r[j] !== 0) break;
    }
  }
  throw Error("Randomizer search exhausted");
}
export function sign(key, message) {
  const { p, top, upper } = key;
  const { r, index, fors } = selectLeaf(key, message);
  const coords = positions(index);
  const parts = [r];
  const { tree, leaf } = coords[0];
  const roots = fors.map((index, c) => {
    const node = forsNode(p, tree, leaf, c);
    const secrets = derive(p, address(0, tree, 6, leaf, 0, c << 10), 1024);
    const levels = merkle(
      secrets.map((v, i) => node(0, i, v)),
      node,
    );
    parts.push(secrets[index], ...siblings(levels, index));
    return root(levels);
  });
  let input = hash(p, address(0, tree, 4, leaf), ...roots);
  for (const [l, { tree: t, leaf: f, height }] of coords.entries()) {
    let d,
      c = 0;
    while (!correctSum((d = digits(p, l, t, f, input, word(c))))) {
      if (++c === 2 ** 32) throw Error("Counter search exhausted");
    }
    parts.push(
      word(c),
      ...starts(p, l, t, f).map((v, i) => chain(p, l, t, f, i, v, 0, d[i])),
    );
    if (l === 2) parts.push(...siblings(top, f), ...upper);
    else {
      const levels = treeLevels(p, l, t, height);
      parts.push(...siblings(levels, f));
      input = root(levels);
    }
  }
  return join(...parts);
}

// Only public inputs enter verification. Keep intermediate nodes for the diagram.
function climb(value, index, path, node) {
  const values = [hex(value)];
  for (const [i, sibling] of path.entries()) {
    const left = index % 2 === 0;
    index >>>= 1;
    value = left
      ? node(i + 1, index, value, sibling)
      : node(i + 1, index, sibling, value);
    values.push(hex(value));
  }
  return { root: value, values, siblings: path.map((v) => hex(v)) };
}
export function verify(pk, message, sig) {
  if (pk.length !== 40 || message.length !== 40 || sig.length !== 6772)
    return null;
  const p = pk.slice(0, N);
  let at = 0;
  const take = (n) => sig.subarray(at, (at += n));
  const r = take(N);
  const selected = route(pk, message, r);
  const coords = positions(selected.index);
  const { tree, leaf } = coords[0];
  const forest = selected.fors.map((index, c) => {
    const node = forsNode(p, tree, leaf, c);
    const opening = take(N);
    return {
      index,
      opening: hex(opening),
      ...climb(node(0, index, opening), index, chunks(take(10 * N)), node),
    };
  });
  let input = hash(p, address(0, tree, 4, leaf), ...forest.map((t) => t.root));
  const layers = [];
  for (const [l, { tree: t, leaf: f, height }] of coords.entries()) {
    const counter = take(4);
    const d = digits(p, l, t, f, input, counter);
    if (!correctSum(d)) return null;
    const values = chunks(take(40 * N));
    const ends = values.map((v, i) => chain(p, l, t, f, i, v, d[i], 15));
    const key = compress(p, l, t, f, ends);
    const path = climb(key, f, chunks(take(height * N)), parent(p, l, t));
    layers.push({
      ...coords[l],
      ...path,
      input: hex(input),
      digits: d,
      counter: parseInt(hex(counter), 16),
      revealed: values.map((v) => hex(v)),
      ends: ends.map((v) => hex(v)),
    });
    input = path.root;
  }
  if (!input.every((v, i) => v === pk[N + i])) return null;
  return {
    ...selected,
    forest,
    layers,
    randomizer: hex(r),
    pk: hex(pk),
    message: hex(message),
  };
}
