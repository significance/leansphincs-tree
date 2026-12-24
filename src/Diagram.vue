<script setup>
import { onMounted, onUnmounted, ref, watch } from "vue";
import { drawRoom } from "./diagram/room";
import { createRenderer } from "./diagram/renderer";
const props = defineProps({ graph: Object, selected: String });
const emit = defineEmits(["select"]);
const room = ref(null),
  tree = ref(null);
defineExpose({
  showTree() {
    tree.value.scrollIntoView({ block: "nearest" });
  },
});
const hashes = ref(false);
let renderer;
onMounted(() => {
  drawRoom(room.value);
  renderer = createRenderer(tree.value, (id) => emit("select", id));
  watch(hashes, renderer.showHashes);
  watch(() => props.graph, renderer.update, { immediate: true });
  watch(
    () => props.selected,
    (id) => renderer.select(id),
    { immediate: true },
  );
});
onUnmounted(() => renderer.dispose());
</script>
<template>
  <div id="stage">
    <svg
      ref="room"
      id="room"
      viewBox="0 0 1200 980"
      preserveAspectRatio="none"
      aria-hidden="true"
    ></svg>
    <svg
      ref="tree"
      id="svg"
      viewBox="0 -16 1200 1012"
      preserveAspectRatio="xMidYMid meet"
      role="group"
      aria-label="Sig hypertree. Arrow keys move between nodes."
    ></svg>
    <button
      class="hash-toggle"
      :aria-pressed="hashes"
      @click="hashes = !hashes"
    >
      # Hashes
    </button>
  </div>
</template>

<style scoped>
.hash-toggle {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 2;
  color: #a1b7db;
  background: #081233e6;
  border: 1px solid #294274;
  font: 600 12px var(--mono);
  border-radius: 6px;
  cursor: pointer;
  padding: 8px 10px;
}
.hash-toggle:hover,
.hash-toggle[aria-pressed="true"] {
  color: var(--cyan);
  border-color: currentColor;
  background: #0e3a4a;
}
</style>
