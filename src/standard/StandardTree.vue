<script setup>
import { onMounted, onUnmounted, onUpdated, ref } from "vue";
import { roving } from "../roving";
import { drawRoom } from "../diagram/room";
import ProofPath from "./ProofPath.vue";
defineProps({ trace: Object, status: String });
const emit = defineEmits(["inspect"]);
const room = ref(null),
  zoom = ref(false);
const proof = ref(null);
let keys;
function wireKeys() {
  if (!proof.value) return;
  keys ??= roving(proof.value);
  keys.refresh();
}
onMounted(() => {
  drawRoom(room.value);
  wireKeys();
});
onUpdated(wireKeys);
onUnmounted(() => keys?.dispose());
function inspectChain(layer, i, chain) {
  emit("inspect", {
    label: "Layer " + i + " · WOTS+C chain " + chain,
    value: layer.revealed[chain],
    extra:
      "Digit " +
      layer.digits[chain] +
      " · " +
      (15 - layer.digits[chain]) +
      (layer.digits[chain] === 14 ? " hash" : " hashes") +
      " to endpoint",
    end: layer.ends[chain],
  });
}
</script>
<template>
  <div id="stage">
    <svg
      id="room"
      ref="room"
      viewBox="0 0 1200 980"
      preserveAspectRatio="none"
      aria-hidden="true"
    />
    <div class="viewport" :class="{ zoom }">
      <svg
        v-if="trace"
        ref="proof"
        class="proof"
        viewBox="0 0 1200 980"
        role="group"
        aria-label="Verified leanSPHINCS paths. Arrow keys move between values."
      >
        <g
          v-for="(layer, i) in trace.layers"
          :key="i"
          :transform="'translate(' + (200 + i * 400) + ' 0)'"
        >
          <text class="label" y="33">L{{ i }} · HEIGHT {{ layer.height }}</text>
          <text y="56" :fill="i === 2 ? 'var(--lime)' : 'var(--mag)'">
            {{ i === 2 ? "PUBLIC ROOT" : "TREE " + layer.tree }} ·
            {{ layer.values.at(-1).slice(0, 10) }}
          </text>
          <path
            v-if="i < 2"
            d="M10 80H195V707H400V668"
            fill="none"
            stroke="var(--mag)"
            stroke-dasharray="4 4"
            opacity=".7"
          />
          <ProofPath
            :path="layer"
            :name="'Layer ' + i"
            :index="layer.leaf"
            transform="translate(0 80)"
            :height="360"
            @inspect="emit('inspect', $event)"
          />
          <path
            :d="
              'M' +
              (layer.leaf % 2 ? 1 : -1) * (i === 2 ? 34 : 65) +
              ' 446L0 474'
            "
            stroke="var(--mag)"
            fill="none"
          />
          <text y="493">
            LEAF {{ layer.leaf }} · WOTS+C · c={{ layer.counter }}
          </text>
          <g
            v-for="(digit, j) in layer.digits"
            :key="j"
            :transform="'translate(' + (j - 19.5) * 8 + ' 512)'"
            class="chain"
            data-key
            tabindex="-1"
            role="button"
            :aria-label="'Layer ' + i + ' chain ' + j"
            @click="inspectChain(layer, i, j)"
          >
            <rect x="-4" y="-6" width="8" height="146" fill="transparent" />
            <path d="M0 0V135" stroke="#24376b" />
            <path
              :d="'M0 0V' + (15 - digit) * 9"
              stroke="var(--mag)"
              stroke-dasharray="2 7"
              stroke-width="3"
            />
            <path
              :d="'M0 ' + (15 - digit) * 9 + 'V135'"
              stroke="var(--lime)"
              stroke-dasharray="2 7"
              stroke-width="3"
            />
            <path
              d="M0 -4L4 3H-4Z"
              :transform="'translate(0 ' + (15 - digit) * 9 + ')'"
              fill="var(--cyan)"
            />
          </g>
          <text y="678" fill="var(--dim)">40 CHAINS × 16 POSITIONS</text>
        </g>
        <path
          d="M200 687V712H600V749"
          stroke="var(--mag)"
          fill="none"
          stroke-dasharray="4 4"
        />
        <text x="600" y="742" fill="var(--mag)">
          FORS PK · {{ trace.layers[0].input.slice(0, 12) }}
        </text>
        <g
          v-for="(branch, i) in trace.forest"
          :key="i"
          :transform="'translate(' + (56 + i * 68) + ' 784)'"
        >
          <path
            :d="'M0 0L' + (8 - i) * 68 + ' -33'"
            stroke="#923d92"
            fill="none"
          />
          <ProofPath
            :path="branch"
            :name="'FORS ' + i"
            :index="branch.index"
            :height="128"
            compact
            @inspect="emit('inspect', $event)"
          />
          <path
            d="M0 -6L6 4H-6Z"
            transform="translate(0 144)"
            fill="var(--cyan)"
            class="opening"
            data-key
            tabindex="-1"
            role="button"
            :aria-label="'FORS ' + i + ' opening'"
            @click="
              emit('inspect', {
                label: 'FORS ' + i + ' · opening',
                value: branch.opening,
              })
            "
          />
          <text y="168">{{ branch.index }}</text>
        </g>
      </svg>
    </div>
    <button
      v-if="trace"
      class="btn zoomer"
      :aria-pressed="zoom"
      @click="zoom = !zoom"
    >
      {{ zoom ? "Fit" : "2×" }}
    </button>
    <div v-if="status" class="status" role="status">{{ status }}</div>
  </div>
</template>
<style scoped>
.viewport {
  position: absolute;
  inset: 0;
  overflow: auto;
}
.proof {
  display: block;
  width: 100%;
  height: 100%;
  font: 14px var(--mono);
  fill: var(--ink);
  text-anchor: middle;
}
.zoom .proof {
  width: 200%;
  height: 200%;
}
.label {
  letter-spacing: 2px;
  font-size: 16px;
}
[data-key]:focus-visible,
.proof :deep([data-key]:focus-visible) {
  outline: 2px solid #fff;
}
.chain,
.opening {
  cursor: pointer;
}
.chain:hover rect {
  fill: #ffffff44;
}
.chain path {
  pointer-events: none;
}
.status,
.zoomer {
  position: absolute;
  z-index: 2;
}
.zoomer {
  right: 6px;
  top: 6px;
  font: 12px var(--mono);
  min-height: 30px;
  padding: 4px 7px;
}
.status {
  background: var(--bg2);
  border: 1px solid var(--line);
  color: var(--cyan);
  padding: 12px;
  border-radius: 8px;
  font: 13px var(--mono);
}
</style>
