<script setup>
import { computed, ref, nextTick } from "vue";
import PanelTabs from "./PanelTabs.vue";
import SigLog from "./SigLog.vue";
import SigBreakdown from "./SigBreakdown.vue";
import AppHeader from "./Header.vue";
import Diagram from "./Diagram.vue";
import { createSession } from "./session";
import Explain from "./Explain.vue";
import { nodeInfo } from "./explanations";

import { buildGraph } from "./diagram/graph";
import { prevOnLeaf } from "./history";
const {
  state,
  sig,
  flip,
  select,
  save,
  replay,
  forget,
  randomize,
  clear,
  clash,
} = createSession();
const graph = computed(() => buildGraph(sig.value, state.history));
const info = computed(() => nodeInfo(sig.value, state, graph.value));

const previous = computed(() => prevOnLeaf(sig.value, state.history));

const tab = ref("SIG");
const inspector = ref(null);
const diagram = ref(null);
function replaySig(message) {
  replay(message);
  diagram.value.showTree();
}
function revealInspector() {
  tab.value = "SIG";
  nextTick(() => inspector.value.scrollIntoView({ block: "nearest" }));
}
function inspect(id) {
  select(id);
  revealInspector();
}
function confirmClear() {
  if (window.confirm("Are you sure you want to forget all saved sigs?"))
    clear();
}
function showClash() {
  clash();
  revealInspector();
}
</script>
<template>
  <AppHeader />
  <div id="app">
    <Diagram
      ref="diagram"
      :graph="graph"
      :selected="state.sel"
      @select="inspect"
    />
    <aside id="side">
      <section>
        <h2>Message bits — tap to flip</h2>
        <div id="bits" role="group" aria-label="message bits">
          <button
            v-for="(bit, i) in state.msg"
            :key="i"
            :class="{ one: bit === '1' }"
            :aria-pressed="bit === '1'"
            :aria-label="'bit ' + i"
            @click="flip(i)"
          >
            {{ bit }}
          </button>
        </div>
        <div class="actions">
          <button class="btn primary" id="signBtn" @click="save">
            <img src="./emoji/nerd.svg" alt="" />Sign &amp; remember
          </button>
          <button class="btn warn" id="clashBtn" @click="showClash">
            <img src="./emoji/cake.svg" alt="" />Birthday clash
          </button>
        </div>
        <div class="utilities">
          <button
            class="btn"
            id="randBtn"
            @click="randomize"
            aria-label="Random message"
            title="Random message"
          >
            <img src="./emoji/dice.svg" alt="" />
          </button>
          <div id="route" aria-live="polite">
            remembered {{ state.history.length
            }}<span v-if="previous.length" class="am">
              · clash r={{ previous.length + 1 }}</span
            ><span
              v-if="
                state.exhausted?.index === sig.index &&
                state.exhausted.saved === state.history.length
              "
              class="am"
            >
              · no unsaved message left on this leaf</span
            >
          </div>
          <button
            class="btn"
            id="clearBtn"
            @click="confirmClear"
            aria-label="Forget all"
            title="Forget all"
          >
            <img src="./emoji/refresh.svg" alt="" />
          </button>
        </div>
      </section>
      <PanelTabs
        v-model="tab"
        label="Sig details"
        :tabs="['SIG', 'EXPLAIN', 'LOG']"
      >
        <template #SIG>
          <div ref="inspector" id="info" v-html="info"></div>
          <SigBreakdown
            :sig="sig"
            :graph="graph"
            :selected="state.sel"
            @select="inspect"
          />
        </template>
        <template #EXPLAIN>
          <Explain :sig="sig" :previous="previous" />
        </template>
        <template #LOG>
          <SigLog
            :entries="state.history"
            :message="state.msg"
            @replay="replaySig"
            @forget="forget"
          />
        </template>
      </PanelTabs>
    </aside>
  </div>
</template>
