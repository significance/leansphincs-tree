<script setup>
import { computed, ref } from "vue";
import { ROOT, K, BITS } from "./toy";
const props = defineProps({ entries: Array, message: String });
defineEmits(["replay", "forget"]);
const expanded = ref(null);
const count = computed(() => new Set(props.entries.map((e) => e.index)).size);
const decimal = (m) => parseInt(m, 2);
const hex = (value, width) => value.toString(16).padStart(width, "0");
</script>

<template>
  <header class="meter">
    <div>
      <strong>{{ entries.length }}</strong> saved
    </div>
    <div>
      <strong>{{ count }}</strong> / 16 leaves
    </div>
  </header>
  <p v-if="!entries.length" class="empty">
    No saved sigs yet. Use <b>Sign &amp; remember</b> to add one.
  </p>
  <ol v-else class="log">
    <li
      v-for="entry in entries"
      :key="entry.number"
      :class="{ current: message === entry.m }"
    >
      <button
        class="replay"
        :aria-current="message === entry.m ? 'true' : undefined"
        :aria-label="entry.m + ' · Replay sig ' + entry.number"
        @click="$emit('replay', entry.m)"
      >
        <span class="serial">{{ String(entry.number).padStart(3, "0") }}</span>
        <strong>{{ entry.m }}</strong>
        <span v-if="BITS === 8" class="register" aria-hidden="true"
          ><i
            v-for="(bit, i) in entry.m"
            :key="i"
            :class="{ on: bit === '1' }"
          ></i
        ></span>
        <span class="hex">0x{{ hex(decimal(entry.m), BITS / 4) }}</span>
      </button>
      <div class="route">
        <div>
          Digest<b>{{ hex(entry.raw, 8) }}</b>
        </div>
        <div>
          Leaf<b>{{ entry.index }}</b>
        </div>
        <div>
          FORS<b>{{ entry.fors.join(" ") }}</b>
        </div>
        <div>
          c₀ / c₁<b>{{ entry.w0.c }} / {{ entry.w1.c }}</b>
        </div>
      </div>
      <div class="tools">
        <button
          :aria-expanded="expanded === entry.number"
          :aria-controls="'record-' + entry.number"
          @click="expanded = expanded === entry.number ? null : entry.number"
        >
          {{ expanded === entry.number ? "− Hide details" : "+ Details" }}
        </button>
        <button
          class="forget"
          :aria-label="'Forget ' + entry.m"
          @click="$emit('forget', entry.m)"
        >
          FORGET
        </button>
      </div>
      <div
        class="record"
        :id="'record-' + entry.number"
        v-if="expanded === entry.number"
      >
        <dl>
          <dt>Message · dec</dt>
          <dd>{{ decimal(entry.m) }}</dd>
          <dt>Randomizer R</dt>
          <dd>{{ entry.R }}</dd>
          <dt>Hypertree</dt>
          <dd>tree {{ entry.t0 }} · leaf {{ entry.f0 }}</dd>
          <dt>FORS pk</dt>
          <dd>{{ entry.M0 }}</dd>
          <dt>Tree root</dt>
          <dd>{{ entry.M1 }}</dd>
          <dt>Public root</dt>
          <dd>{{ ROOT }}</dd>
        </dl>
        <h3>Sig values</h3>
        <div class="block" v-for="(row, i) in entry.rows" :key="row.name">
          <div class="key">
            <b>{{ row.name }}</b>
            <span v-if="i >= K">{{
              (i === K ? entry.w0 : entry.w1).d.join(" · ")
            }}</span>
            <span>{{ row.detail }}</span>
          </div>
          <div class="words">
            <span v-for="(val, j) in row.values" :key="j">{{ val }}</span>
          </div>
        </div>
      </div>
    </li>
  </ol>
</template>
