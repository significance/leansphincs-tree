/* ---------- toy primitives ---------- */
import { midi } from "./profile";
const N = midi ? 8 : 6;
function mix(s) {
  let h = 0x9e3779b9 | 0;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
  }
  return h >>> 0;
}
function H(...parts) {
  return mix(parts.join("\u001f")).toString(16).padStart(8, "0").slice(0, N);
}
function H32(...parts) {
  return mix(parts.join("\u001f"));
}
const th = (P, addr, x) => H("th", P, addr, x);
const K = midi ? 4 : 3,
  A = midi ? 3 : 2,
  V = midi ? 8 : 4,
  W = 4,
  T = midi ? 13 : 7,
  BITS = midi ? 16 : 8;
const S = "alice-seed",
  P = H("P", S),
  PRF = H("prf", S);

/* WOTS+C */
function wotsSecrets(l, t, f) {
  return Array.from({ length: V }, (_, i) => H("wsk", S, l, t, f, i));
}
function chain(l, t, f, i, v, from, to) {
  for (let j = from; j < to; j++) v = th(P, `C${l}.${t}.${f}.${i}.${j}`, v);
  return v;
}
function digits(l, t, f, M, c) {
  const h = H32("enc", P, l, t, f, M, c);
  return Array.from({ length: V }, (_, i) => (h >>> (2 * i)) & 3);
}
function wotsKey(l, t, f) {
  const sk = wotsSecrets(l, t, f);
  const grid = sk.map((x, i) => {
    const g = [x];
    for (let j = 1; j < W; j++)
      g.push(th(P, `C${l}.${t}.${f}.${i}.${j - 1}`, g[j - 1]));
    return g;
  });
  return {
    sk,
    grid,
    ends: grid.map((g) => g[W - 1]),
    pk: th(P, `WP${l}.${t}.${f}`, grid.map((g) => g[W - 1]).join("")),
  };
}
function wotsSign(l, t, f, M) {
  let c = 0,
    d;
  for (; ; c++) {
    d = digits(l, t, f, M, c);
    if (d.reduce((a, b) => a + b, 0) === T) break;
  }
  return { c, d };
}

/* Merkle */
function merkle(nodeFn, leaves) {
  const levels = [leaves];
  let cur = leaves,
    z = 0;
  while (cur.length > 1) {
    z++;
    const nx = [];
    for (let i = 0; i < cur.length; i += 2)
      nx.push(nodeFn(z, i / 2, cur[i] + cur[i + 1]));
    levels.push(nx);
    cur = nx;
  }
  return levels;
}
const treeNode = (l, t) => (z, i, x) => th(P, `T${l}.${t}.${z}.${i}`, x);

/* FORS */
function forsTrees(t0, f0) {
  return Array.from({ length: K }, (_, c) => {
    const sk = Array.from({ length: 1 << A }, (_, j) =>
      H("fsk", S, t0, f0, c, j),
    );
    const nf = (z, i, x) => th(P, `F${t0}.${f0}.${c}.${z}.${i}`, x);
    const levels = merkle(
      nf,
      sk.map((x, j) => nf(0, j, x)),
    );
    return { sk, levels, root: levels[A][0] };
  });
}
const forsPk = (t0, f0, roots) => th(P, `FR${t0}.${f0}`, roots.join(""));

/* the whole hypertree, precomputed */
const L0 = [0, 1, 2, 3].map((t) => {
  const w = [0, 1, 2, 3].map((f) => wotsKey(0, t, f));
  return {
    w,
    levels: merkle(
      treeNode(0, t),
      w.map((x) => x.pk),
    ),
  };
});
const L1 = (() => {
  const w = [0, 1, 2, 3].map((f) => wotsKey(1, 0, f));
  return {
    w,
    levels: merkle(
      treeNode(1, 0),
      w.map((x) => x.pk),
    ),
  };
})();
const ROOT = L1.levels[2][0];

function digest(R, m) {
  const h = H32("msg", R, P, ROOT, m);
  return {
    index: h & 15,
    fors: Array.from(
      { length: K },
      (_, i) => (h >>> (4 + A * i)) & ((1 << A) - 1),
    ),
    raw: h,
  };
}
const randomizer = (m) => H("R", PRF, P, m);
// Hypertree leaf for a message, without building the FORS trees or grinding counters.
function leafOf(m) {
  return digest(randomizer(m), m).index;
}
function sign(m) {
  const R = randomizer(m);
  const { index, fors, raw } = digest(R, m);
  const t0 = index >> 2,
    f0 = index & 3;
  const trees = forsTrees(t0, f0);
  const M0 = forsPk(
    t0,
    f0,
    trees.map((t) => t.root),
  );
  const w0 = wotsSign(0, t0, f0, M0);
  const M1 = L0[t0].levels[2][0];
  const w1 = wotsSign(1, 0, t0, M1);
  return { m, R, raw, index, fors, t0, f0, trees, M0, w0, M1, w1 };
}

export { sign, leafOf, L0, L1, ROOT, P, V, W, BITS, A, T, K };

// Reconstruct one WOTS+C public key from the signed input and public sig fields.
export function recoverWots(layer, tree, leaf, input, counter, values) {
  const positions = digits(layer, tree, leaf, input, counter);
  const rows = values.map((value, index) => {
    const digit = positions[index];
    return {
      index,
      digit,
      value,
      remaining: W - 1 - digit,
      end: chain(layer, tree, leaf, index, value, digit, W - 1),
    };
  });
  const pk = th(
    P,
    `WP${layer}.${tree}.${leaf}`,
    rows.map((row) => row.end).join(""),
  );
  return { rows, pk };
}
