import { computed, ref, shallowRef } from "vue";

// Only one job runs at a time. A newer edit supersedes all queued messages.
export function useSigner() {
  const trace = shallowRef(null),
    sig = shallowRef(null);
  const status = ref("Preparing demo key…");
  const ready = computed(() => sig.value !== null);
  let worker,
    latest,
    busy = false;
  function request(message) {
    if (!worker) return;
    latest = message;
    sig.value = null;
    if (busy) return;
    busy = true;
    if (trace.value) status.value = "Signing and verifying…";
    worker.postMessage(message);
  }
  function stop() {
    worker?.terminate();
    worker = null;
  }
  function fail() {
    stop();
    sig.value = null;
    status.value = "Worker stopped. Reload to retry.";
  }
  function start(instance, message) {
    worker = instance;
    worker.onerror = fail;
    worker.onmessage = ({ data }) => {
      if (data.error) return fail();
      if (data.done !== undefined) {
        status.value = "Building top tree · " + data.done + " / 1024";
        return;
      }
      busy = false;
      if (data.result.message !== latest) return request(latest);
      trace.value = data.result;
      sig.value = data.bytes;
      status.value = "";
    };
    request(message);
  }
  return { trace, sig, status, ready, start, request, stop };
}
