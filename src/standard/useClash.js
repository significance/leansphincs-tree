import { ref, shallowRef } from "vue";

// One birthday search at a time, in its own worker, so signing stays responsive.
export function useClash() {
  const searched = ref(0),
    busy = ref(false),
    found = shallowRef(null);
  let worker;
  function stop() {
    worker?.terminate();
    worker = null;
    busy.value = false;
  }
  function start(instance, pk, seed) {
    stop();
    worker = instance;
    busy.value = true;
    searched.value = 0;
    return new Promise((resolve) => {
      const finish = (value) => {
        stop();
        if (value) found.value = value;
        resolve(value);
      };
      worker.onerror = () => finish(null);
      worker.onmessage = ({ data }) => {
        if (data.error) return finish(null);
        searched.value = data.searched;
        if (data.pair) finish(data);
      };
      worker.postMessage({ pk, seed });
    });
  }
  return { searched, busy, found, start, stop };
}
