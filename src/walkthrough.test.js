import { expect, test } from "vitest";
import { sign, L0, L1, W } from "./toy";
import { walkthrough } from "./walkthrough";
import { buildGraph } from "./diagram/graph";

test.each(["01101011", "11101011", "00000000"])(
  "the two stages agree with the diagram for %s",
  (message) => {
    const sig = sign(message);
    const graph = buildGraph(sig, []);
    const keys = [L0[sig.t0].w[sig.f0], L1.w[sig.t0]];
    const layers = walkthrough(sig);
    expect(layers).toHaveLength(2);
    for (const { layer, rows, pk } of layers) {
      expect(pk).toBe(keys[layer].pk);
      expect(rows).toHaveLength(4);
      for (const row of rows) {
        const id = "w" + layer + "c" + row.index + "." + row.digit;
        expect(graph.lit.get(id)).toBe("cyan");
        expect(row.value).toBe(graph.byId.get(id).info.val);
        expect(row.digit + row.remaining).toBe(W - 1);
        expect(row.end).toBe(keys[layer].ends[row.index]);
      }
    }
  },
);
