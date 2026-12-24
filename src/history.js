export function prevOnLeaf(s, history) {
  return history.filter((h) => h.index === s.index && h.m !== s.m);
}
