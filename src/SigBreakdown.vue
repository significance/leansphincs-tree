<script setup>
import { midi } from "./profile";
import { computed } from "vue";
import { sigRows } from "./sigRows";
const props = defineProps({ sig: Object, graph: Object, selected: String });
defineEmits(["select"]);
const rows = computed(() => sigRows(props.sig, props.graph));
</script>
<template>
  <div class="breakdown">
    <h2>Sig breakdown</h2>
    <dl>
      <dt>Digest</dt>
      <dd>{{ sig.raw.toString(16).padStart(8, "0") }}</dd>
      <dt>Leaf {{ sig.index }}</dt>
      <dd>tree {{ sig.t0 }} · leaf {{ sig.f0 }}</dd>
      <dt>Randomizer R</dt>
      <dd>{{ sig.R }}</dd>
    </dl>
    <div class="part" v-for="row in rows" :key="row.name">
      <div>
        {{ row.name }} <span>{{ row.detail }}</span>
      </div>
      <div class="values" :class="{ midi }">
        <button
          v-for="node in row.values"
          :key="node.id"
          :aria-pressed="selected === node.id"
          @click="$emit('select', node.id)"
        >
          {{ node.info.val }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.values.midi {
  grid-template-columns: repeat(2, 1fr);
}
</style>
