import { test, expect } from "vitest";
import { buildGraph } from "./graph";
import { sign } from "../toy";
import { nodeInfo } from "../explanations";

const sig = sign("01101011");
test("all edges connect existing nodes with unique IDs", () => {
  const { nodes, links, byId } = buildGraph(sig, []);
  expect(byId.size).toBe(nodes.length);
  for (const { source, target } of links) {
    expect(byId.has(source)).toBe(true);
    expect(byId.has(target)).toBe(true);
  }
});
test("each visible node has an inspector heading", () => {
  const graph = buildGraph(sig, []);
  for (const { id } of graph.nodes) {
    const html = nodeInfo(sig, { sel: id, history: [] }, graph);
    expect(html, id).toMatch(/^<h3>[^<]+<\/h3>/);
    expect(html, id).not.toContain("undefined");
  }
});
