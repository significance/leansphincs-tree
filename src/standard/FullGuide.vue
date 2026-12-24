<script setup>
import { ref } from "vue";
import PanelTabs from "../PanelTabs.vue";
import { EXPECTED, KEPT_LEAVES } from "./birthday";
defineProps({ trace: Object, previous: Array, search: Object });
const count = (n) => n.toLocaleString("en-US");
const stage = ref("SIGN");
const parts = [
  ["Randomizer", 20, "var(--amber)"],
  ["FORS openings", 3740, "var(--cyan)"],
  ["Chain values", 2400, "var(--mag)"],
  ["Three counters", 12, "var(--ink)"],
  ["Sibling paths", 600, "var(--lime)"],
];
</script>
<template>
  <div id="story">
    <PanelTabs
      v-model="stage"
      label="Explanation stages"
      :tabs="['SIGN', 'VERIFY', 'BYTES', 'BDAY']"
    >
      <template #SIGN>
        <h3>Alice signs</h3>
        <p>
          Alice publishes the message and sig once. Anyone with her public key
          can check them later.
        </p>
        <h2>01　Choose a path</h2>
        <p>
          Each edit signs 40 bytes in a worker with a public, all-zero demo
          seed. The digest selects
          <b>{{ trace ? "leaf " + trace.index : "a leaf" }}</b> and one opening
          from each of 17 FORS trees.
        </p>
        <h2>02　Sign each layer</h2>
        <p>
          Each counter makes 40 digits add up to 375. A digit tells Alice how
          many steps to hash along one chain before publishing that value. Each
          cell below is one hexadecimal digit.
        </p>
        <div v-for="(layer, i) in trace?.layers" :key="i" class="matrix">
          <h4>
            Layer {{ i }} <span>counter {{ layer.counter }}</span>
          </h4>
          <div class="digits-grid">
            <span v-for="(digit, j) in layer.digits" :key="j">{{
              digit.toString(16)
            }}</span>
          </div>
        </div>
        <p>
          The top tree keeps 1,024 leaves. Ten surrogate siblings complete the
          path to height 20.
        </p>
      </template>
      <template #VERIFY>
        <h3 class="ma">Bob verifies</h3>
        <p>
          Bob needs only the message, public key and sig. Alice can be offline.
        </p>
        <h2>01　FORS</h2>
        <p>
          Bob recomputes the digest. He follows ten siblings from each opening,
          then hashes all 17 roots into the FORS public key.
        </p>
        <code>{{ trace?.layers[0].input }}</code>
        <h2>02　Hypertree</h2>
        <p>
          Bob hashes each published chain value another 15 minus its digit
          steps. He combines the 40 endpoints, then follows the sibling path to
          each root.
        </p>
        <div v-for="(layer, i) in trace?.layers" :key="i">
          <h4>
            Layer {{ i }} <span>{{ layer.height }} siblings</span>
          </h4>
          <code class="ma">{{ layer.values.at(-1) }}</code>
        </div>
        <h2>03　Public root</h2>
        <p>
          Bob accepts only when the final root matches the second half of the
          public key.
        </p>
        <code class="li">{{ trace?.pk.slice(40) }}</code>
      </template>
      <template #BYTES>
        <h3>6,772 bytes</h3>
        <p>
          The sig carries five kinds of data. The message and public key travel
          separately.
        </p>
        <div class="scale" aria-hidden="true">
          <i
            v-for="[name, size, color] in parts"
            :key="name"
            :style="{ flex: size, background: color }"
          ></i>
        </div>
        <dl>
          <template v-for="[name, size, color] in parts" :key="name">
            <dt><i :style="{ background: color }"></i>{{ name }}</dt>
            <dd>{{ size.toLocaleString("en-US") }} B</dd>
          </template>
        </dl>
        <h2>Key material</h2>
        <p>
          Keccak-256 and SHAKE256 produce 20-byte tree values. The 40-byte
          public key contains a public seed and the top root.
        </p>
        <a
          href="https://github.com/ethereum/lean-sphincs/tree/f563f22fd4c0b08921627a74915a1b9e7422285d"
          >Ethereum reference · 160-v1 →</a
        >
      </template>
      <template #BDAY>
        <h3 class="birthday">Birthday</h3>
        <p v-if="previous?.length">
          Including this message, {{ previous.length + 1 }} saved messages use
          leaf {{ trace.index }}. Amber marks them in the log.
        </p>
        <p v-else>
          No other saved message uses
          <b>{{ trace ? "leaf " + trace.index : "this leaf" }}</b>. Choose
          <b>Birthday clash</b> to find two messages that share one.
        </p>
        <p v-if="search">
          The last search drew {{ count(search.searched) }} random messages
          before two of them landed on leaf {{ search.index }}.
        </p>
        <h2>01　Why a pair is cheap</h2>
        <p>
          The kept top tree confines every sig to
          {{ count(KEPT_LEAVES) }} hypertree leaves. Hitting one chosen leaf
          takes about a million messages. Any two messages share a leaf after
          about {{ count(EXPECTED) }}, the square root of the space times
          √(π/2). The finder computes each candidate’s leaf, including the
          randomizer grind, and signs only the colliding pair.
        </p>
        <h2>02　Why it stays safe</h2>
        <p>
          A shared leaf reuses one WOTS+C key on the same FORS public key, which
          reveals nothing new. Each sig does expose one of 1,024 secrets in each
          of 17 FORS trees. A forger needs a fresh message that lands on that
          leaf with all 17 indices among the revealed ones. Even on that leaf,
          the chance is near 2<sup>−153</sup> after two sigs. With the full
          2<sup>30</sup> leaves a pair takes about 41,000 messages, and the
          margin stays far out of reach.
        </p>
      </template>
    </PanelTabs>
  </div>
</template>
<style scoped>
h2 {
  margin: 20px 0 6px;
}
.birthday {
  color: var(--amber);
}
h4 {
  display: flex;
  justify-content: space-between;
  font-weight: 600;
  margin: 12px 0 6px;
}
h4 span,
dd {
  font: 12px var(--mono);
  color: var(--dim);
  margin: 0;
}
code {
  display: block;
  overflow-wrap: anywhere;
  font: 12px/1.6 var(--mono);
}
.digits-grid {
  display: grid;
  grid-template-columns: repeat(10, 1fr);
  gap: 2px;
  text-align: center;
  font: 13px/1.7 var(--mono);
  color: var(--cyan);
  margin-bottom: 14px;
}
.digits-grid span {
  background: #10244a;
  border-radius: 2px;
}
.scale {
  display: flex;
  gap: 2px;
  height: 14px;
  margin: 18px 0;
}
.scale i {
  min-width: 2px;
}
dl {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 10px;
  margin-bottom: 22px;
}
dd {
  text-align: right;
}
dt i {
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: 10px;
  border-radius: 1px;
}
</style>
