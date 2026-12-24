import { A, K, BITS, L0, L1, W, ROOT, P, T } from "./toy";
const dg = (arr) =>
  `<span class="digits">${arr.map((x) => `<i>${x}</i>`).join("")}</span>`;
const kv = (o) =>
  `<div class="kv">${Object.entries(o)
    .map(([k, v]) => `<b>${k}</b><span>${v}</span>`)
    .join("")}</div>`;

export function nodeInfo(cur, state, { byId, lit }) {
  function status(id) {
    const c = lit.get(id);
    return c === "cyan"
      ? '<span class="hi">revealed by Alice in this sig</span>'
      : c === "mag"
        ? '<span class="ma">recomputed by Bob from revealed values</span>'
        : c === "lime"
          ? '<span class="li">walked by Alice, never revealed</span>'
          : c === "amber"
            ? '<span class="am">revealed by an earlier sig</span>'
            : '<span style="color:var(--dim)">exists in the key, untouched by this sig</span>';
  }
  const n = byId.get(state.sel);
  const s = cur;
  if (!n) {
    return `<h3>FORS trees · leaf ${s.index}</h3><p>Tap a node or a value below to inspect it. Cyan marks what Alice sends in the sig. Magenta marks what Bob computes.</p>`;
  }
  const i = n.info || {};
  let h = "",
    body = "",
    facts = { value: i.val, status: status(n.id) };
  if (n.id === "msg") {
    h = "Message";
    body = `<p>The ${BITS} bits Alice signs. In Ethereum this is the 40-byte Frame signing hash. The sig is deterministic in the message: same bits, same sig, nothing new leaks.</p>`;
  } else if (n.id === "dig") {
    h = "Digest";
    body = `<p>H(R ‖ P ‖ root ‖ message), with R = H(prf, P, m). Carved into fields: 4 bits pick hypertree leaf <b>${s.index}</b> (tree ${s.t0}, leaf ${s.f0}); ${K}×${A} bits pick FORS indices <b>${s.fors.join(", ")}</b>. Real: 30 index bits + 170 FORS bits from one Keccak-256.</p>`;
    facts = {
      R: s.R,
      digest: i.val,
      "index bits": s.index.toString(2).padStart(4, "0") + " → " + s.index,
      "fors bits": s.fors.map((f) => f.toString(2).padStart(A, "0")).join(" "),
    };
  } else if (n.id === "m1r") {
    h = "Public key root";
    body = `<p>The top of the hypertree. Public key = P ‖ root. Bob compares what he climbs to against this; a match is the only check in the whole scheme.</p>`;
    facts = { P, root: ROOT };
  } else if (n.id.startsWith("m1i")) {
    h = `Top-tree node`;
    body = `<p>Inner Merkle node of the layer-1 tree, hash of its two children with a unique address in the tweak. Bob needs it either computed (on his path) or supplied as a sibling.</p>`;
  } else if (n.id.startsWith("w1pk")) {
    const t = i.leaf,
      key = L1.w[t];
    h = `Layer-1 WOTS+C key ${t}`;
    body = `<p>Leaf ${t} of the top tree. This one-time key signs exactly one thing, ever: the root of layer-0 tree ${t}. Every message that lands in tree ${t} reuses it on the same root, which is harmless.</p>`;
    facts = { pk: key.pk, signs: L0[t].levels[2][0], status: status(n.id) };
    if (t === s.t0) facts.digits = dg(s.w1.d) + " counter " + s.w1.c;
  } else if (n.id.startsWith("m0r")) {
    const t = i.tree;
    h = `Root of layer-0 tree ${t}`;
    body = `<p>Fixed for the whole tree. It is the message the layer-1 WOTS+C key ${t} signs. Real: height-5 trees, rebuilt by the signer on every sig.</p>`;
  } else if (n.id.startsWith("m0i")) {
    h = `Layer-0 tree ${i.tree} node`;
    body = `<p>Inner Merkle node. On the active path Bob computes it; its sibling Alice ships as part of the auth path.</p>`;
  } else if (n.id.startsWith("w0pk")) {
    const { tree: t, leaf: f, hleaf } = i;
    const used = state.history.filter((x) => x.index === hleaf);
    h = `Hypertree leaf ${hleaf} — WOTS+C key (tree ${t}, leaf ${f})`;
    body = `<p>One of 16 one-time keys at the bottom of the hypertree (leanSPHINCS has 2<sup>30</sup>, and its Standard profile uses 2<sup>20</sup> of them). It signs the FORS public key beneath it, which is a function of the leaf, not of the message, so reuse on this leaf always signs the same value.</p><p>Messages remembered on this leaf: <b>${used.length}</b>${used.length ? " — " + used.map((u) => u.m).join(", ") : ""}. ${used.length > 1 ? '<span class="am">Birthday clash: FORS secrets accumulate below it.</span>' : ""}</p>`;
    facts = { pk: i.val, status: status(n.id) };
  } else if (n.kind === "secret" && i.chain != null) {
    h = `WOTS+C secret, layer ${i.layer} chain ${i.chain}`;
    body = `<p>Alice derives the start of chain ${i.chain} from the demo seed and the key’s address. She reveals the starting value only when the digit is zero.</p>`;
  } else if (n.kind === "chainnode") {
    const d = (i.layer ? s.w1 : s.w0).d[i.chain];
    h = `WOTS+C layer ${i.layer}, chain ${i.chain}, position ${i.pos}`;
    body = `<p>H<sup>${i.pos}</sup>(sk<sub>${i.chain}</sub>). Digit d<sub>${i.chain}</sub> = <b>${d}</b>: Alice includes position ${d} in the sig. Later, Bob applies ${W - 1 - d} more hashes to reach position ${W - 1}. ${i.pos < d ? "Below the revealed point — secret." : i.pos === d ? "This is the revealed value." : "Bob computes this."}</p><p>Digits ${dg((i.layer ? s.w1 : s.w0).d)} sum to T=${T} after grinding counter ${(i.layer ? s.w1 : s.w0).c}. Equal-sum vectors cannot dominate each other, so a forger cannot just walk further.</p>`;
  } else if (n.id === "fpk") {
    h = "FORS public key";
    body = `<p>Compression of the ${K} FORS roots. Not published: it is the <i>message</i> for the layer-0 WOTS+C key. Because the roots belong to the leaf, this value is the same for every message on leaf ${s.index}.</p>`;
  } else if (n.id.startsWith("fr")) {
    h = `FORS tree ${i.fors} root`;
  } else if (n.id.startsWith("fi")) {
    h = `FORS tree ${i.fors} inner node`;
    body = `<p>Hash of two children at height ${i.z - 1}. Bob combines the active node with its sibling to compute their parent.</p>`;
  } else if (n.id.startsWith("fl")) {
    h = `FORS tree ${i.fors} leaf ${i.leaf}`;
    body = `<p>Hash of secret s<sub>${i.leaf}</sub>. ${i.leaf === s.fors[i.fors] ? "Bob computes this from the revealed secret." : i.leaf === (s.fors[i.fors] ^ 1) ? "Shipped as the auth-path sibling." : "Not involved this time."}</p>`;
  } else if (n.id.startsWith("fs")) {
    h = `FORS tree ${i.fors} secret ${i.leaf}`;
    body = `<p>This tree holds ${1 << A} secrets. The digest selects secret ${s.fors[i.fors]}. Bob hashes that secret to get the leaf and uses ${A} siblings to reconstruct root <b>${s.trees[i.fors].root}</b>.</p>`;
  }
  return `<h3>${h}</h3>${body}${kv(facts)}`;
}
