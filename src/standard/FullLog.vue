<script setup>
import { ref } from "vue";
defineProps({ entries: Array, message: String, leaf: Number });
defineEmits(["replay", "forget"]);
const expanded = ref(null);
</script>
<template>
  <div class="meter">
    <span>Saved messages</span
    ><b>{{ String(entries.length).padStart(3, "0") }}</b>
  </div>
  <p v-if="!entries.length">
    No saved sigs yet. Choose <b>Sign &amp; remember</b> to keep a message here
    until reload.
  </p>
  <ol class="log">
    <li
      v-for="entry in entries"
      :key="entry.number"
      :class="{ current: message === entry.message }"
    >
      <button
        class="replay"
        :aria-current="message === entry.message ? 'true' : undefined"
        :aria-label="'Replay sig ' + entry.number"
        @click="$emit('replay', entry)"
      >
        <span class="serial">{{ String(entry.number).padStart(3, "0") }}</span>
        <strong
          >{{ entry.message.slice(0, 8) }}…{{ entry.message.slice(-8) }}</strong
        >
        <svg
          class="arrow"
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 16 16"
        >
          <path
            d="M3 13L13 3M4 3H13V12"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
          />
        </svg>
      </button>
      <div class="route">
        <div>
          Digest<b>{{ entry.digest.slice(0, 8) }}…</b>
        </div>
        <div>
          Leaf<b
            :class="{ am: entry.index === leaf && entry.message !== message }"
            >{{ entry.index }}</b
          >
        </div>
        <div>
          Counters<b>{{ entry.counters.join(" / ") }}</b>
        </div>
      </div>
      <div class="tools">
        <button
          :aria-expanded="expanded === entry.number"
          @click="expanded = expanded === entry.number ? null : entry.number"
        >
          {{ expanded === entry.number ? "− Hide details" : "+ Details" }}
        </button>
        <button
          class="forget"
          :aria-label="'Forget sig ' + entry.number"
          @click="$emit('forget', entry.number)"
        >
          FORGET
        </button>
      </div>
      <div v-if="expanded === entry.number" class="record">
        <h3>Message · 40 B</h3>
        <code>{{ entry.message }}</code>
        <h3>Digest · 32 B</h3>
        <code>{{ entry.digest }}</code>
        <h3>Randomizer · 20 B</h3>
        <code>{{ entry.randomizer }}</code>
        <h3>FORS indices</h3>
        <code>{{ entry.fors.join(" · ") }}</code>
      </div>
    </li>
  </ol>
</template>
<style scoped>
.replay strong {
  font-size: 13px;
  letter-spacing: 0;
}
.arrow {
  margin-left: auto;
}
.route {
  grid-template-columns: 1fr 0.8fr 1.5fr;
}
.route b {
  overflow-wrap: anywhere;
}
code {
  font: 12px/1.55 var(--mono);
  overflow-wrap: anywhere;
  color: var(--cyan);
}
</style>
