import { demoKey, sign, verify } from "./scheme";
import { hexToBytes } from "@noble/hashes/utils.js";
let key;
self.onmessage = ({ data: message }) => {
  try {
    key ??= demoKey((done) => self.postMessage({ done }));
    const m = hexToBytes(message);
    const bytes = sign(key, m);
    const result = verify(key.pk, m, bytes);
    if (!result) throw Error("Public root mismatch");
    self.postMessage({ result, bytes }, [bytes.buffer]);
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
