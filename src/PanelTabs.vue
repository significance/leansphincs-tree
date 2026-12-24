<script setup>
const active = defineModel({ type: String, required: true });
const { tabs, label } = defineProps({
  tabs: { type: Array, required: true },
  label: { type: String, required: true },
});
function navigate(event, index) {
  const target = {
    ArrowLeft: (index + tabs.length - 1) % tabs.length,
    ArrowRight: (index + 1) % tabs.length,
    Home: 0,
    End: tabs.length - 1,
  }[event.key];
  if (target === undefined) return;
  event.preventDefault();
  active.value = tabs[target];
  event.currentTarget.parentElement.children[target].focus();
}
</script>
<template>
  <div role="tablist" :aria-label="label">
    <button
      v-for="(tab, index) in tabs"
      :key="tab"
      role="tab"
      :id="'tab-' + tab"
      :aria-controls="'panel-' + tab"
      :aria-selected="active === tab"
      :tabindex="active === tab ? 0 : -1"
      @click="active = tab"
      @keydown="navigate($event, index)"
    >
      {{ tab }}
    </button>
  </div>
  <section
    v-for="tab in tabs"
    :key="tab"
    role="tabpanel"
    :id="'panel-' + tab"
    :aria-labelledby="'tab-' + tab"
    :hidden="active !== tab"
    tabindex="0"
  >
    <slot :name="tab" />
  </section>
</template>
