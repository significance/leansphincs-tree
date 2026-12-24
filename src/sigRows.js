// Use the same revealed values and ordering as the graph's highlighted paths.
export function sigRows(sig, graph) {
  const { lit, byId } = graph;
  const revealed = [...lit]
    .filter(([id, color]) => color === "cyan" && id !== "msg")
    .map(([id]) => byId.get(id));
  return [
    ...sig.fors.map((leaf, tree) => ({
      name: "FORS " + tree,
      detail: "leaf " + leaf,
      values: revealed.filter((n) => n.info.fors === tree),
    })),
    ...[sig.w0, sig.w1].map((key, layer) => ({
      name: "WOTS+C " + layer,
      detail: "c = " + key.c,
      values: revealed.filter(
        (n) => n.id.startsWith("w" + layer) || n.id.startsWith("m" + layer),
      ),
    })),
  ];
}
