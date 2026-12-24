import { test, expect, beforeAll } from "vitest";
import { createHash } from "node:crypto";
import { demoKey, sign, verify } from "./scheme";
import { bytesToHex } from "@noble/hashes/utils.js";
// ethereum/lean-sphincs f563f22 evm/sphincs.py, zero seed, Standard.
// SHA-256 checksums cover all 6772 serialized bytes.
let key;
beforeAll(() => {
  key = demoKey();
}, 30000);
test("Standard profile matches the reference public key", () => {
  expect(bytesToHex(key.pk)).toBe(
    "7738fcd7f59fb18e3bbc9fd651c118d08f24fa60061fe4e5792cf79cf3fd4b17397b1206a7a180c2",
  );
});
test.each([
  ["ramp", "0f35114609e87795cbfaa6cdf7571200bd3e92fa9894ec1cbf7de69c0f3549f7"],
  ["zeros", "74ae924778d895a943947e6d15896d11410bfdedc3a0e3dc3169f4d5a2138787"],
])(
  "reference message %s",
  (kind, checksum) => {
    const m = Uint8Array.from({ length: 40 }, (_, i) =>
      kind === "ramp" ? i : 0,
    );
    const bytes = sign(key, m);
    expect(bytes).toHaveLength(6772);
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(checksum);
    const trace = verify(key.pk, m, bytes);
    expect(trace.layers.map((row) => row.siblings.length)).toEqual([5, 5, 20]);
    expect(trace.forest).toHaveLength(17);
    expect(trace.layers[2].values.at(-1)).toBe(trace.pk.slice(40));
    expect(verify(key.pk, m, bytes.slice(1))).toBeNull();
    bytes[bytes.length - 1] ^= 1;
    expect(verify(key.pk, m, bytes)).toBeNull();
  },
  10000,
);
