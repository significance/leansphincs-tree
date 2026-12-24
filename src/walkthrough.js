import { L0, L1, recoverWots } from "./toy";

export function walkthrough(sig) {
  const { t0, f0 } = sig;
  return [
    {
      layer: 0,
      tree: t0,
      leaf: f0,
      input: sig.M0,
      key: L0[t0].w[f0],
      wots: sig.w0,
    },
    { layer: 1, tree: 0, leaf: t0, input: sig.M1, key: L1.w[t0], wots: sig.w1 },
  ].map(({ layer, tree, leaf, input, key, wots }) => {
    const values = wots.d.map((digit, i) => key.grid[i][digit]);
    return {
      layer,
      input,
      counter: wots.c,
      ...recoverWots(layer, tree, leaf, input, wots.c, values),
    };
  });
}
