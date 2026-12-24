import { midi } from "./profile";
import { computed, reactive } from "vue";
import { buildGraph } from "./diagram/graph";
import { sigRows } from "./sigRows";
import { sign, leafOf, BITS } from "./toy";
export function createSession() {
  const state = reactive({
    msg: midi ? "0110101110010100" : "01101011",
    history: [],
    sel: null,
    exhausted: null,
  });
  const sig = computed(() => sign(state.msg));
  function flip(i) {
    const bits = [...state.msg];
    bits[i] = bits[i] === "1" ? "0" : "1";
    state.msg = bits.join("");
  }
  function select(id) {
    state.sel = id;
  }
  function replay(message) {
    if (!state.history.some((entry) => entry.m === message)) return;
    state.msg = message;
    state.sel = "msg";
  }
  function forget(message) {
    state.history = state.history.filter((entry) => entry.m !== message);
  }
  function clear() {
    state.history = [];
  }
  function save() {
    remember(sig.value);
  }
  let sequence = 0;
  const remember = (s) => {
    if (state.history.some((entry) => entry.m === s.m)) return;
    const { m, index, fors, R, raw, t0, f0, w0, w1, M0, M1 } = s;
    const rows = sigRows(s, buildGraph(s, [])).map(
      ({ name, detail, values }) => ({
        name,
        detail,
        values: values.map((n) => n.info.val),
      }),
    );
    state.history.push({
      number: ++sequence,
      m,
      index,
      fors,
      R,
      raw,
      t0,
      f0,
      w0,
      w1,
      M0,
      M1,
      rows,
    });
  };
  function randomize() {
    state.msg = Array.from({ length: BITS }, () =>
      Math.random() < 0.5 ? "0" : "1",
    ).join("");
  }
  // Remember the current sig, then find another message on the same hypertree leaf.
  function clash() {
    save();
    const target = sig.value.index;
    const total = 1 << BITS;
    const start = Math.floor(Math.random() * total);
    for (let k = 0; k < total; k++) {
      const m = ((start + k) % total).toString(2).padStart(BITS, "0");
      if (state.history.some((h) => h.m === m) || leafOf(m) !== target)
        continue;
      const s = sign(m);
      state.msg = m;
      remember(s);
      state.sel = `fs0.${s.fors[0]}`;
      return;
    }
    state.exhausted = { index: target, saved: state.history.length };
  }

  return {
    state,
    sig,
    flip,
    save,
    select,
    replay,
    forget,
    clear,
    randomize,
    clash,
  };
}
