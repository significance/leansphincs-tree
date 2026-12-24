import { test, expect, vi } from "vitest";
import { useClash } from "./useClash";

function harness() {
  const worker = { postMessage: vi.fn(), terminate: vi.fn() };
  const clash = useClash();
  const done = clash.start(worker, "pk", "seed");
  const reply = (data) => worker.onmessage({ data });
  return { clash, worker, reply, done };
}
test("progress counts up and the pair resolves the search", async () => {
  const { clash, worker, reply, done } = harness();
  expect(worker.postMessage).toHaveBeenCalledWith({ pk: "pk", seed: "seed" });
  expect(clash.busy.value).toBe(true);
  reply({ searched: 64 });
  expect(clash.searched.value).toBe(64);
  reply({ searched: 70, pair: ["aa", "bb"], index: 5 });
  expect(await done).toEqual({ searched: 70, pair: ["aa", "bb"], index: 5 });
  expect(clash.found.value.index).toBe(5);
  expect(clash.busy.value).toBe(false);
  expect(worker.terminate).toHaveBeenCalledOnce();
});
test("a worker error resolves null and keeps the last result", async () => {
  const first = harness();
  first.reply({ searched: 2, pair: ["aa", "bb"], index: 1 });
  await first.done;
  const { clash, worker, reply, done } = harness();
  reply({ error: "boom" });
  expect(await done).toBeNull();
  expect(clash.found.value).toBeNull();
  expect(clash.busy.value).toBe(false);
  expect(worker.terminate).toHaveBeenCalledOnce();
});
