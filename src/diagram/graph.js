import { A, K, L0, L1, V, W, ROOT } from "../toy";
import { prevOnLeaf } from "../history";
const treeCenterX = (t) => 195 + t * 270; // x centre of layer-0 tree t
const leafX = (t, f) => treeCenterX(t) + (f - 1.5) * 50; // x of hypertree leaf (t,f)

function forsId(c, z, i) {
  if (z === A) return `fr${c}`;
  if (z === 0) return `fl${c}.${i}`;
  return `fi${c}.${i}.${z}`;
}

export function buildGraph(s, history) {
  const nodes = [],
    links = [],
    byId = new Map();
  const add = (id, tx, ty, kind, label, info) => {
    const n = {
      id,
      tx,
      ty,
      kind,
      label,
      info,
      r:
        kind === "root"
          ? 10
          : kind === "pk"
            ? 8
            : kind === "secret"
              ? 5.5
              : 6.5,
    };
    nodes.push(n);
    byId.set(id, n);
    return n;
  };
  const link = (a, b, kind = "edge") =>
    links.push({ source: a, target: b, kind });
  // message + digest
  add("msg", 600, 40, "msgnode", "message bits", { val: s.m });
  add("dig", 600, 78, "msgnode", "digest", {
    val: s.raw.toString(16).padStart(8, "0"),
  });
  link("msg", "dig", "msg");
  // layer 1 tree
  add("m1r", 600, 135, "root", "PUBLIC KEY root", { val: ROOT });
  [0, 1].forEach((j) => {
    add(`m1i${j}`, 465 + j * 270, 185, "node", "h", {
      val: L1.levels[1][j],
      layer: 1,
      z: 1,
      i: j,
    });
    link(`m1i${j}`, "m1r");
  });
  [0, 1, 2, 3].forEach((t) => {
    add(`w1pk${t}`, treeCenterX(t), 240, "pk", `WOTS pk`, {
      val: L1.w[t].pk,
      layer: 1,
      leaf: t,
    });
    link(`w1pk${t}`, `m1i${t >> 1}`);
  });
  // expanded WOTS layer 1 for active tree
  const expand = (tag, key, l, t, f, cx, yTop, pkId) => {
    for (let i = 0; i < V; i++) {
      const x = cx + ((i - (V - 1) / 2) * 198) / (V - 1);
      for (let j = 0; j < W; j++) {
        const id = `${tag}c${i}.${j}`;
        add(
          id,
          x,
          yTop + (W - 1 - j) * 32,
          j === 0 ? "secret" : "chainnode",
          j === 0 ? `sk${i}` : `${i}:${j}`,
          { val: key.grid[i][j], layer: l, tree: t, leaf: f, chain: i, pos: j },
        );
        if (j > 0) link(`${tag}c${i}.${j - 1}`, id, "chain");
      }
      link(`${tag}c${i}.${W - 1}`, pkId);
    }
  };
  expand("w1", L1.w[s.t0], 1, 0, s.t0, treeCenterX(s.t0), 300, `w1pk${s.t0}`);
  // layer 0 trees
  [0, 1, 2, 3].forEach((t) => {
    add(`m0r${t}`, treeCenterX(t), 455, "root", `root tree ${t}`, {
      val: L0[t].levels[2][0],
      layer: 0,
      tree: t,
    });
    [0, 1].forEach((j) => {
      add(`m0i${t}.${j}`, treeCenterX(t) - 50 + j * 100, 505, "node", "h", {
        val: L0[t].levels[1][j],
        layer: 0,
        tree: t,
        z: 1,
        i: j,
      });
      link(`m0i${t}.${j}`, `m0r${t}`);
    });
    [0, 1, 2, 3].forEach((f) => {
      add(`w0pk${t}.${f}`, leafX(t, f), 555, "pk", "", {
        val: L0[t].w[f].pk,
        layer: 0,
        tree: t,
        leaf: f,
        hleaf: t * 4 + f,
      });
      link(`w0pk${t}.${f}`, `m0i${t}.${f >> 1}`);
    });
  });
  link(`m0r${s.t0}`, `w1c0.0`, "msg");
  // expanded WOTS layer 0 for active leaf
  expand(
    "w0",
    L0[s.t0].w[s.f0],
    0,
    s.t0,
    s.f0,
    treeCenterX(s.t0),
    615,
    `w0pk${s.t0}.${s.f0}`,
  );
  // FORS for active leaf
  add("fpk", 600, 745, "pk", "FORS pk", { val: s.M0 });
  link("fpk", "w0c0.0", "msg");
  s.trees.forEach((tr, c) => {
    const cx = ((c + 1) * 1200) / (K + 1);
    const spacing = A === 2 ? 55 : 26;
    for (let z = A; z >= 0; z--) {
      const row = tr.levels[z];
      row.forEach((val, i) => {
        const id = forsId(c, z, i);
        const x = cx + (i - (row.length - 1) / 2) * spacing * 2 ** z;
        const y = 795 + (A - z) * (A === 2 ? 45 : 36);
        const label = z === A ? `fors root ${c}` : z ? "h" : `L${i}`;
        add(id, x, y, "node", label, {
          val,
          fors: c,
          z,
          i,
          leaf: z === 0 ? i : undefined,
        });
        link(id, z === A ? "fpk" : forsId(c, z + 1, i >> 1));
        if (z === 0) {
          const secret = `fs${c}.${i}`;
          add(secret, x, 935, "secret", `s${i}`, {
            val: tr.sk[i],
            fors: c,
            leaf: i,
          });
          link(secret, id);
        }
      });
    }
  });
  return { nodes, links, byId, ...highlights(s, history, byId) };
}
function highlights(s, history, byId) {
  const lit = new Map(),
    litLinks = new Set();
  const light = (id, c) => {
    if (byId.has(id) && !(lit.get(id) === "cyan" && c === "amber"))
      lit.set(id, c);
  };
  const lightLink = (a, b) => litLinks.add(a + ">" + b);

  light("msg", "cyan");
  light("dig", "mag");
  lightLink("msg", "dig");
  // FORS
  s.fors.forEach((f, c) => {
    light(`fs${c}.${f}`, "cyan");
    lightLink(`fs${c}.${f}`, forsId(c, 0, f));
    for (let z = 0; z < A; z++) {
      const index = f >> z;
      const active = forsId(c, z, index);
      const sibling = forsId(c, z, index ^ 1);
      const parent = forsId(c, z + 1, index >> 1);
      light(active, "mag");
      light(sibling, "cyan");
      lightLink(active, parent);
      lightLink(sibling, parent);
    }
    light(`fr${c}`, "mag");
    lightLink(`fr${c}`, "fpk");
  });
  light("fpk", "mag");
  lightLink("fpk", "w0c0.0");
  prevOnLeaf(s, history).forEach((h) =>
    h.fors.forEach((f, c) => {
      light(`fs${c}.${f}`, "amber");
    }),
  );
  // WOTS L0
  const w = (tag, d, pkId) => {
    d.forEach((x, i) => {
      for (let j = 0; j < W; j++)
        light(`${tag}c${i}.${j}`, j < x ? "lime" : j === x ? "cyan" : "mag");
      for (let j = 1; j < W; j++)
        lightLink(`${tag}c${i}.${j - 1}`, `${tag}c${i}.${j}`);
      lightLink(`${tag}c${i}.${W - 1}`, pkId);
    });
    light(pkId, "mag");
  };
  w("w0", s.w0.d, `w0pk${s.t0}.${s.f0}`);
  // Merkle L0 (active tree)
  light(`w0pk${s.t0}.${s.f0 ^ 1}`, "cyan");
  light(`m0i${s.t0}.${s.f0 >> 1}`, "mag");
  light(`m0i${s.t0}.${(s.f0 >> 1) ^ 1}`, "cyan");
  light(`m0r${s.t0}`, "mag");
  [
    [`w0pk${s.t0}.${s.f0}`, `m0i${s.t0}.${s.f0 >> 1}`],
    [`w0pk${s.t0}.${s.f0 ^ 1}`, `m0i${s.t0}.${s.f0 >> 1}`],
    [`m0i${s.t0}.${s.f0 >> 1}`, `m0r${s.t0}`],
    [`m0i${s.t0}.${(s.f0 >> 1) ^ 1}`, `m0r${s.t0}`],
    [`m0r${s.t0}`, "w1c0.0"],
  ].forEach(([a, b]) => lightLink(a, b));
  // WOTS L1 + Merkle L1
  w("w1", s.w1.d, `w1pk${s.t0}`);
  light(`w1pk${s.t0 ^ 1}`, "cyan");
  light(`m1i${s.t0 >> 1}`, "mag");
  light(`m1i${(s.t0 >> 1) ^ 1}`, "cyan");
  light("m1r", "lime");
  [
    [`w1pk${s.t0}`, `m1i${s.t0 >> 1}`],
    [`w1pk${s.t0 ^ 1}`, `m1i${s.t0 >> 1}`],
    [`m1i${s.t0 >> 1}`, "m1r"],
    [`m1i${(s.t0 >> 1) ^ 1}`, "m1r"],
  ].forEach(([a, b]) => lightLink(a, b));
  // earlier sigs: their hypertree leaves
  history.forEach((h) => {
    if (h.index !== s.index)
      light(`w0pk${h.index >> 2}.${h.index & 3}`, "amber");
  });
  return { lit, litLinks };
}
