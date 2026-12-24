<script setup>
import { nextTick, computed, onMounted, onUnmounted, ref, watch } from "vue";
import { bytesToHex, hexToBytes } from "@noble/hashes/utils.js";
import StandardTree from "./StandardTree.vue";
import ModeLink from "../ModeLink.vue";
import { useSigner } from "./useSigner";
import { useClash } from "./useClash";
import FullGuide from "./FullGuide.vue";
import FullLog from "./FullLog.vue";
import PanelTabs from "../PanelTabs.vue";
const bytes = ref(Array.from({ length: 40 }, (_, i) => i));
const message = computed(() => bytesToHex(Uint8Array.from(bytes.value)));
const offset = ref(0);
const bits = computed(() =>
  bytes.value[offset.value].toString(2).padStart(8, "0"),
);
const { trace, sig, ready, status, start, request, stop } = useSigner();
const tab = ref("SIG"),
  history = ref([]),
  detail = ref(null);
let sequence = 0;
const clashing = useClash();
// Messages a finished clash search still has to sign and remember, in order.
const queue = ref([]);
// The live message is one of the pair the last search found.
const twin = computed(() =>
  Boolean(clashing.found.value?.pair.includes(message.value)),
);
const previous = computed(() =>
  ready.value
    ? history.value.filter(
        (entry) =>
          entry.index === trace.value.index && entry.message !== message.value,
      )
    : [],
);
onMounted(() => {
  document.title = "leanSPHINCS · FULL";
  start(
    new Worker(new URL("./worker.js", import.meta.url), { type: "module" }),
    message.value,
  );
});
onUnmounted(() => {
  stop();
  clashing.stop();
});
watch(
  message,
  (value) => {
    detail.value = null;
    if (value !== queue.value[0]) queue.value = [];
    request(value);
  },
  { flush: "sync" },
);
watch(ready, (ok) => {
  if (!ok || message.value !== queue.value[0]) return;
  save();
  queue.value.shift();
  if (queue.value.length) replay({ message: queue.value[0] });
});
async function clash() {
  if (!ready.value || clashing.busy.value) return;
  save();
  const seed = bytesToHex(
    Uint8Array.from({ length: 16 }, () => Math.floor(Math.random() * 256)),
  );
  const found = await clashing.start(
    new Worker(new URL("./clashWorker.js", import.meta.url), {
      type: "module",
    }),
    trace.value.pk,
    seed,
  );
  if (!found) return;
  queue.value = [...found.pair];
  replay({ message: found.pair[0] });
}
function randomize() {
  bytes.value = Array.from(
    globalThis.crypto.getRandomValues(new Uint8Array(40)),
  );
}
function save() {
  if (
    !ready.value ||
    history.value.some((entry) => entry.message === message.value)
  )
    return;
  const { digest, index, fors, layers, randomizer } = trace.value;
  history.value.push({
    number: ++sequence,
    message: message.value,
    digest,
    index,
    fors,
    randomizer,
    counters: layers.map((l) => l.counter),
  });
}
function replay(entry) {
  bytes.value = Array.from(hexToBytes(entry.message));
}
const inspector = ref(null);
function inspect(node) {
  if (!ready.value) return;
  detail.value = node;
  tab.value = "SIG";
  nextTick(() => inspector.value?.scrollIntoView({ block: "nearest" }));
}
function download() {
  const url = URL.createObjectURL(
    new Blob([sig.value], { type: "application/octet-stream" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "leansphincs-demo.sig";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
</script>
<template>
  <header id="hdr">
    <ModeLink />
    <div class="p">
      h = 5 + 5 + 20 · FORS k=17 a=10 · WOTS+C V=40 W=16 T=375 · Keccak-256 +
      SHAKE256
    </div>

    <div id="legend">
      <span class="tri" style="--c: var(--cyan)">Published in sig</span>
      <span style="--c: var(--mag)">Verifier computes</span>
      <span style="--c: var(--lime)">Private steps / public root</span>
      <span style="--c: #5174c9">Active paths only</span>
    </div>
  </header>
  <div id="app">
    <StandardTree :trace="trace" :status="status" @inspect="inspect" />
    <aside id="side">
      <section>
        <h2>Message · 40 bytes · select a byte</h2>
        <div class="bytes">
          <button
            v-for="(byte, i) in bytes"
            :key="i"
            :aria-label="'Byte ' + i"
            :aria-pressed="offset === i"
            @click="offset = i"
          >
            {{ byte.toString(16).padStart(2, "0") }}
          </button>
        </div>
        <div id="bits" role="group" :aria-label="'Bits of byte ' + offset">
          <button
            v-for="(bit, i) in bits"
            :key="i"
            :aria-label="'bit ' + i"
            :aria-pressed="bit === '1'"
            :class="{ one: bit === '1' }"
            @click="bytes[offset] ^= 1 << (7 - i)"
          >
            {{ bit }}
          </button>
        </div>
        <div class="actions">
          <button class="btn primary" :disabled="!ready" @click="save">
            <img src="../emoji/nerd.svg" alt="" />Sign &amp; remember
          </button>
          <button
            class="btn warn"
            id="clashBtn"
            :disabled="!ready || clashing.busy.value"
            @click="clash"
          >
            <img src="../emoji/cake.svg" alt="" />Birthday clash
          </button>
        </div>
        <div class="utilities">
          <button
            class="btn"
            aria-label="Random message"
            title="Random message"
            @click="randomize"
          >
            <img src="../emoji/dice.svg" alt="" />
          </button>
          <div class="line" role="status">
            <span :class="{ li: ready }" data-testid="verification">{{
              ready ? "Verified · 6,772 B" : "Pending"
            }}</span>
            <span v-if="clashing.busy.value" class="am"
              >searching ·
              {{ clashing.searched.value.toLocaleString("en") }}</span
            >
            <span v-else-if="twin" class="am"
              >found after
              {{ clashing.found.value.searched.toLocaleString("en") }}</span
            >
            <span v-else
              >saved {{ history.length
              }}<span v-if="previous.length" class="am">
                · clash r={{ previous.length + 1 }}</span
              ></span
            >
          </div>
        </div>
      </section>
      <PanelTabs
        v-model="tab"
        label="Full details"
        :tabs="['SIG', 'EXPLAIN', 'LOG']"
      >
        <template #SIG>
          <div v-if="ready" class="record">
            <div v-if="detail" ref="inspector" class="selected">
              <h2>{{ detail.label }}</h2>
              <code>{{ detail.value }}</code>
              <template v-if="detail.end"
                ><p>{{ detail.extra }}</p>
                <code>{{ detail.end }}</code></template
              >
            </div>
            <div class="readout">
              <h2>Hypertree leaf</h2>
              <strong>{{ trace.index }}</strong>
            </div>
            <p v-if="previous.length" class="am">
              Shared with {{ previous.length }} earlier saved
              {{ previous.length === 1 ? "message" : "messages" }}. The same
              WOTS+C key signs the same FORS public key again. The randomizer,
              FORS openings and their paths change.
            </p>
            <p>Tap a node or chain for its full 20-byte value.</p>
            <table>
              <thead>
                <tr>
                  <th>Layer</th>
                  <th>Tree</th>
                  <th>Leaf</th>
                  <th>Height</th>
                  <th>Counter</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(layer, i) in trace.layers" :key="i">
                  <td>{{ i }}</td>
                  <td>{{ layer.tree }}</td>
                  <td>{{ layer.leaf }}</td>
                  <td>{{ layer.height }}</td>
                  <td>{{ layer.counter }}</td>
                </tr>
              </tbody>
            </table>
            <h2>FORS · 17 openings</h2>
            <div class="indices">
              <button
                v-for="(value, i) in trace.fors"
                :key="i"
                :aria-label="'FORS ' + i + ' opening ' + value"
                @click="
                  inspect({
                    label: 'FORS ' + i + ' · opening',
                    value: trace.forest[i].opening,
                  })
                "
              >
                {{ value }}
              </button>
            </div>
            <h2>Public key · 40 B</h2>
            <code>{{ trace.pk }}</code>
            <h2>Digest · 32 B</h2>
            <code data-testid="digest">{{ trace.digest }}</code>
            <h2>Randomizer · 20 B</h2>
            <code>{{ trace.randomizer }}</code>
            <button class="btn primary" @click="download">
              Save 6,772-byte sig
            </button>
          </div>
          <p class="note">
            Public demo seed · under audit · never use for funds.
          </p>
        </template>
        <template #EXPLAIN>
          <FullGuide
            :trace="ready ? trace : null"
            :previous="previous"
            :search="clashing.found.value"
          />
        </template>
        <template #LOG>
          <FullLog
            :entries="history"
            :message="message"
            :leaf="ready ? trace.index : null"
            @replay="replay"
            @forget="history = history.filter((e) => e.number !== $event)"
          />
        </template>
      </PanelTabs>
    </aside>
  </div>
</template>
<style scoped>
.bytes {
  display: grid;
  grid-template-columns: repeat(10, 1fr);
  gap: 3px;
  margin-bottom: 10px;
}
.bytes button {
  background: var(--bg2);
  border: 1px solid var(--line);
  border-radius: 4px;
  color: var(--ink);
  font: 12px var(--mono);
  padding: 5px 0;
}
.bytes [aria-pressed="true"] {
  color: var(--cyan);
  border-color: currentColor;
}
.utilities {
  grid-template-columns: 48px minmax(0, 1fr);
}
/* Two phrases that never break inside. On a narrow panel the second one
   drops to its own line, still flush right. */
.line {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 2px 12px;
  color: var(--dim);
  font: clamp(10px, 3.2cqw, 12px) var(--mono);
}
.line > span {
  white-space: nowrap;
}
.line > span:last-child {
  margin-left: auto;
}
.record .am {
  margin-bottom: 10px;
}
.readout {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.readout strong {
  font: 600 22px var(--mono);
  letter-spacing: -0.035em;
  color: var(--ink);
}
.readout h2 {
  margin: 0;
}
.indices {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 3px;
}
.indices button {
  font: 12px var(--mono);
  border-radius: 3px;
  padding: 6px 0;
  border: 1px solid #193056;
  background: var(--bg2);
  color: var(--cyan);
}
.indices button:hover {
  border-color: currentColor;
}
.record p {
  margin: 0 0 10px;
}
.record h2 {
  margin: 16px 0 6px;
}
.record h2:first-child {
  margin-top: 0;
}
table {
  width: 100%;
  border-collapse: collapse;
  text-align: right;
  font: 12px var(--mono);
}
td,
th {
  padding: 5px 0;
  border-bottom: 1px solid var(--line);
}
th:first-child,
td:first-child {
  text-align: left;
}
th {
  font: 550 11px var(--sans);
  color: var(--dim);
}
code {
  display: block;
  overflow-wrap: anywhere;
  color: var(--cyan);
  font: 12px/1.55 var(--mono);
}
.selected {
  border-left: 2px solid var(--cyan);
  padding: 8px;
  background: var(--bg2);
  margin-bottom: 14px;
}
.note {
  color: var(--amber);
  font-size: 11px;
}
.record .btn {
  margin-top: 14px;
  padding: 8px 12px;
}
</style>
