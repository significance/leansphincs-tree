<script setup>
import { computed } from "vue";
const props = defineProps({
  path: Object,
  index: Number,
  height: Number,
  compact: Boolean,
  name: String,
});
const emit = defineEmits(["inspect"]);
const steps = computed(() => {
  const count = props.path.siblings.length;
  const gap = props.height / count;
  const dx = props.compact ? 10 : count === 20 ? 34 : 65;
  const x = (i) => (i === count ? 0 : (props.index >>> i) & 1 ? dx : -dx);
  return props.path.siblings.map((value, i) => ({
    value,
    x: x(i),
    parent: x(i + 1),
    y: gap * (count - i),
    gap,
  }));
});
function inspect(label, value) {
  emit("inspect", { label: props.name + " · " + label, value });
}
</script>
<template>
  <g :class="{ compact }">
    <g
      v-for="(step, i) in steps"
      :key="i"
      :transform="'translate(0 ' + step.y + ')'"
    >
      <path
        :d="
          'M' +
          step.x +
          ' 0L' +
          step.parent +
          ' ' +
          -step.gap +
          'L' +
          -step.x +
          ' 0'
        "
        stroke="var(--mag)"
        fill="none"
        stroke-opacity=".65"
      />
      <circle
        :cx="step.x"
        :r="compact ? 3 : 6"
        fill="var(--mag)"
        data-key
        tabindex="-1"
        role="button"
        :aria-label="name + ' height ' + i"
        @click.stop="inspect('height ' + i, path.values[i])"
      />
      <path
        :transform="
          'translate(' + -step.x + ' 0) scale(' + (compact ? 0.6 : 1) + ')'
        "
        d="M0 -7L7 5H-7Z"
        fill="var(--cyan)"
        data-key
        tabindex="-1"
        role="button"
        :aria-label="name + ' sibling ' + i"
        @click.stop="inspect('sibling ' + i, step.value)"
      />
      <text
        v-if="!compact && steps.length === 5"
        :x="step.x > 0 ? -80 : 80"
        :text-anchor="step.x > 0 ? 'end' : 'start'"
        y="4"
        fill="var(--cyan)"
        >{{ step.value.slice(0, 8) }}</text
      >
    </g>
    <path
      d="M-10 0L-5 -9H5L10 0L5 9H-5Z"
      :transform="compact ? 'scale(.42)' : ''"
      :fill="name === 'Layer 2' ? 'var(--lime)' : 'var(--mag)'"
      data-key
      tabindex="-1"
      role="button"
      :aria-label="name + ' root'"
      @click.stop="inspect('root', path.values.at(-1))"
    />
  </g>
</template>
<style scoped>
circle,
path[fill]:not([fill="none"]) {
  cursor: pointer;
}
circle:hover,
path[fill]:not([fill="none"]):hover {
  stroke: white;
  stroke-width: 2;
}
text {
  pointer-events: none;
}
</style>
