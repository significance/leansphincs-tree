import { expect, test, vi } from "vitest";
import { createSession } from "./session";
import { buildGraph } from "./diagram/graph";
import { walkthrough } from "./walkthrough";
import { sigRows } from "./sigRows";
import { L0, L1 } from "./toy";

vi.mock("./profile", () => ({ midi: true }));

test("MIDI publishes a secret and one sibling per FORS level", () => {
  const session = createSession();
  const sig = session.sig.value;
  const graph = buildGraph(sig, []);
  const rows = sigRows(sig, graph);
  expect(sig.m).toHaveLength(16);
  expect(sig.trees).toHaveLength(4);
  sig.trees.forEach(({ sk, levels }, i) => {
    const leaf = sig.fors[i];
    expect(sk).toHaveLength(8);
    expect(rows[i].values.map((n) => n.info.val)).toEqual([
      sk[leaf],
      levels[0][leaf ^ 1],
      levels[1][(leaf >> 1) ^ 1],
      levels[2][(leaf >> 2) ^ 1],
    ]);
  });
  expect(graph.byId.size).toBe(graph.nodes.length);
  for (const { source, target } of graph.links) {
    expect(graph.byId.has(source) && graph.byId.has(target)).toBe(true);
  }
});
test("MIDI reconstructs both eight-chain keys after every bit flip", () => {
  const session = createSession();
  for (let bit = 0; bit < 16; bit++) {
    session.flip(bit);
    const sig = session.sig.value;
    const layers = walkthrough(sig);
    expect(layers.map((l) => l.pk)).toEqual([
      L0[sig.t0].w[sig.f0].pk,
      L1.w[sig.t0].pk,
    ]);
    for (const { rows } of layers) {
      expect(rows).toHaveLength(8);
      expect(rows.reduce((sum, row) => sum + row.digit, 0)).toBe(13);
      for (const row of rows) expect(row.value).toMatch(/^[a-f0-9]{8}$/);
    }
  }
});
test("MIDI Birthday clash saves two messages on one hypertree leaf", () => {
  const session = createSession();
  const { state } = session;
  const first = session.sig.value;
  session.clash();
  const second = session.sig.value;
  expect(state.history.map((entry) => entry.m)).toEqual([first.m, second.m]);
  expect(second.m).not.toBe(first.m);
  expect(second.m).toHaveLength(16);
  expect(second.index).toBe(first.index);
  expect(state.sel).toBe(`fs0.${second.fors[0]}`);
  session.clash();
  expect(state.history).toHaveLength(3);
  expect(new Set(state.history.map((entry) => entry.index)).size).toBe(1);
});
