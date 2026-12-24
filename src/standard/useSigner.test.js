import { test, expect, vi } from "vitest";
import { useSigner } from "./useSigner";

function harness() {
  const worker = { postMessage: vi.fn(), terminate: vi.fn() };
  const signer = useSigner();
  signer.start(worker, "a");
  const reply = (data) => worker.onmessage({ data });
  return { signer, worker, reply };
}
test("edits during key generation skip obsolete frames and keep the last edit", () => {
  const { signer, worker, reply } = harness();
  signer.request("b");
  signer.request("c");
  reply({ done: 32 });
  expect(worker.postMessage.mock.calls).toEqual([["a"]]);
  reply({ result: { message: "a" } });
  expect(signer.trace.value).toBeNull();
  expect(worker.postMessage.mock.calls).toEqual([["a"], ["c"]]);
  reply({ result: { message: "c" }, bytes: [3] });
  expect(signer.trace.value.message).toBe("c");
  expect(signer.sig.value).toEqual([3]);
});
test("a pending edit cannot download the previous sig", () => {
  const { signer, reply } = harness();
  reply({ result: { message: "a" }, bytes: [1] });
  signer.request("b");
  expect(signer.sig.value).toBeNull();
  expect(signer.ready.value).toBe(false);
});
test("a failed worker cannot accept more requests", () => {
  const { signer, worker, reply } = harness();
  reply({ error: "failure" });
  signer.request("b");
  expect(worker.terminate).toHaveBeenCalledOnce();
  expect(worker.postMessage).toHaveBeenCalledOnce();
  expect(signer.ready.value).toBe(false);
});
