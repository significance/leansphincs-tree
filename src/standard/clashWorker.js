import { hexToBytes } from "@noble/hashes/utils.js";
import { demoMaterial } from "./scheme";
import { findClash } from "./birthday";
self.onmessage = ({ data: { pk, seed } }) => {
  try {
    const key = { ...demoMaterial(), pk: hexToBytes(pk) };
    const found = findClash(key, hexToBytes(seed), (searched) =>
      self.postMessage({ searched }),
    );
    if (!found) throw Error("No clash within the search limit");
    self.postMessage(found);
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
