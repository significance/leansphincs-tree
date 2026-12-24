import { test, expect, beforeAll } from "vitest";
import { hexToBytes } from "@noble/hashes/utils.js";
import { demoKey, demoMaterial, selectLeaf, sign, verify } from "./scheme";
import { EXPECTED, findClash } from "./birthday";

let key;
beforeAll(() => {
  key = demoKey();
}, 30000);

test("selectLeaf agrees with the randomizer and leaf of a full sig", () => {
  const m = Uint8Array.from({ length: 40 }, (_, i) => i);
  const trace = verify(key.pk, m, sign(key, m));
  const { r, index, digest } = selectLeaf(key, m);
  expect(index).toBe(trace.index);
  expect(digest).toBe(trace.digest);
  expect([...r]).toEqual([...hexToBytes(trace.randomizer)]);
  expect(demoMaterial().p).toEqual(key.p);
});

test("findClash returns two messages whose sigs share one hypertree leaf", () => {
  const progress = [];
  const found = findClash(
    { ...demoMaterial(), pk: key.pk },
    new Uint8Array(16),
    (n) => progress.push(n),
  );
  expect(found.pair[0]).not.toBe(found.pair[1]);
  expect(found.searched).toBeGreaterThan(1);
  expect(found.searched).toBeLessThan(EXPECTED * 8);
  expect(progress.at(-1) ?? 0).toBeLessThanOrEqual(found.searched);
  for (const hex of found.pair) {
    const m = hexToBytes(hex);
    expect(verify(key.pk, m, sign(key, m)).index).toBe(found.index);
  }
}, 60000);
