<script setup>
import { midi } from "./profile";
import { computed, ref } from "vue";
import PanelTabs from "./PanelTabs.vue";
import { BITS, ROOT, T, W } from "./toy";
import { walkthrough } from "./walkthrough";
const props = defineProps({ sig: Object, previous: Array });
const layers = computed(() => walkthrough(props.sig));
const stage = ref("SIGN");
const example = computed(() =>
  layers.value[0].rows.find((row) => row.digit > 0 && row.remaining > 0),
);
</script>

<template>
  <div id="story">
    <PanelTabs
      v-model="stage"
      label="Explanation stages"
      :tabs="['SIGN', 'VERIFY', 'BDAY']"
    >
      <template #SIGN>
        <h3>Alice · Sign</h3>
        <p>
          Alice publishes the message and sig once. Anyone with her public key
          can verify them later, even when Alice is offline.
        </p>

        <p>
          Alice hashes the randomizer <b>{{ sig.R }}</b>, public key and message
          <b>{{ sig.m }}</b>. The digest
          <b>{{ sig.raw.toString(16).padStart(8, "0") }}</b> selects leaf
          <b>{{ sig.index }}</b> and FORS indices
          <b>{{ sig.fors.join(" · ") }}</b>.
        </p>
        <p>
          She includes the selected FORS secrets and their sibling paths. Each
          WOTS+C digit tells her how many times to hash a chain’s starting
          value. She puts the <span class="hi">cyan value</span> in the sig.
        </p>
        <p v-if="midi">
          Each of the four FORS trees has eight leaves. Alice sends one secret
          and three siblings per tree. Bob uses those siblings to climb from
          each selected leaf to its root.
        </p>
        <table v-for="layer in layers" :key="layer.layer" class="signing">
          <caption>
            WOTS+C
            {{
              layer.layer
            }}
            ·
            {{
              layer.layer === 0 ? "FORS pk" : "Tree root"
            }}
            <b>{{ layer.input }}</b>
            · c={{
              layer.counter
            }}
          </caption>
          <thead>
            <tr>
              <th>Chain</th>
              <th>Digit</th>
              <th>Hashes</th>
              <th>In sig</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in layer.rows" :key="row.index">
              <th scope="row">{{ row.index }}</th>
              <td>{{ row.digit }}</td>
              <td>{{ row.digit }}</td>
              <td class="hi">{{ row.value }}</td>
            </tr>
          </tbody>
        </table>
        <p>
          Each counter <b>c</b> makes the {{ midi ? "eight" : "four" }} digits
          add up to {{ T }}. The sig carries both counters, the randomizer, the
          revealed values and the sibling paths.
        </p> </template
      ><template #VERIFY
        ><h3 class="verify">Bob · Verify</h3>
        <p>
          Bob recomputes the digest from the published data. He uses the FORS
          paths to reconstruct <b>{{ sig.M0 }}</b>. With that input and the
          first counter, he derives the same digits independently.
        </p>
        <p>
          Each chain ends at position {{ W - 1 }}. Bob applies
          <b>{{ W - 1 }} − digit</b> hashes to the value in the sig. Zero means
          the value is already the endpoint.
        </p>
        <p v-if="example">
          For layer 0, chain {{ example.index }}, Alice hashed
          {{ example.digit === 1 ? "once" : "twice" }} and published
          <b class="hi">{{ example.value }}</b>. Bob hashes that value
          {{ example.remaining === 1 ? "once" : "twice" }} to get
          <b class="ma">{{ example.end }}</b>.
        </p>
        <template v-for="layer in layers" :key="layer.layer">
          <table class="verifying">
            <caption>
              WOTS+C
              {{
                layer.layer
              }}
              · digits
              {{
                layer.rows.map((row) => row.digit).join(" · ")
              }}
            </caption>
            <thead>
              <tr>
                <th>Chain</th>
                <th>In sig</th>
                <th>Hashes</th>
                <th>End</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in layer.rows" :key="row.index">
                <th scope="row">{{ row.index }}</th>
                <td class="hi">{{ row.value }}</td>
                <td>{{ row.remaining }}</td>
                <td :class="row.remaining ? 'ma' : 'hi'">{{ row.end }}</td>
              </tr>
            </tbody>
          </table>
          <p>
            Bob hashes the {{ midi ? "eight" : "four" }} endpoints together to
            get one-time pk <b class="ma">{{ layer.pk }}</b>.
            <template v-if="layer.layer === 0">
              From leaf {{ sig.f0 }} in tree {{ sig.t0 }}, the sibling path
              leads to <b>{{ sig.M1 }}</b>. This root and the second counter
              give him the next {{ midi ? "eight" : "four" }} digits.</template
            >
            <template v-else>
              He follows the path from leaf {{ sig.t0 }} in the top tree. He
              accepts only if the result matches Alice’s published root
              <b class="li">{{ ROOT }}</b>.</template
            >
          </p>
        </template> </template
      ><template #BDAY
        ><h3 class="birthday">Birthday</h3>
        <p v-if="previous.length">
          Including this message, {{ previous.length + 1 }} distinct messages
          use leaf {{ sig.index }}. Amber marks values revealed earlier.
        </p>
        <p v-else>
          No other saved message uses leaf {{ sig.index }}. Choose
          <b>Birthday clash</b> to see two messages use the same leaf.
        </p>
        <p>
          The {{ BITS }}-bit message has
          {{ (1 << BITS).toLocaleString("en") }} values, but the digest only
          picks one of 16 leaves. Two messages share a leaf far sooner than a
          forger could guess a secret. Each clash adds the revealed FORS secrets
          of the new message to the same {{ midi ? "four" : "three" }} trees.
        </p>
        <p v-if="midi">
          In MIDI every tree holds eight secrets instead of four. A forger needs
          more clashes before every index of a fresh message is already
          revealed. The leanSPHINCS Standard profile uses 17 trees of 1,024
          leaves and 2<sup>20</sup> hypertree leaves to push that well out of
          reach.
        </p>
      </template></PanelTabs
    >
  </div>
</template>

<style scoped>
h3 {
  color: var(--cyan);
}
.verify {
  color: var(--mag);
}
table {
  width: 100%;
  border-collapse: collapse;
  font: 12px/1.6 var(--mono);
  margin-bottom: 12px;
  background: var(--bg2);
}
caption {
  text-align: left;
  color: var(--ink);
  padding: 4px 0 6px;
}
th,
td {
  padding: 4px 2px;
  border-bottom: 1px solid var(--line);
  text-align: center;
}
th {
  color: var(--dim);
  font-weight: 500;
}
.birthday {
  color: var(--amber);
}
</style>
