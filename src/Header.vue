<script setup>
import { midi } from "./profile";
import ModeLink from "./ModeLink.vue";
</script>
<template>
  <header id="hdr">
    <ModeLink />
    <div class="p" v-if="midi">
      hypertree 2 layers × height 2 · FORS k=4 a=3 · WOTS+C V=8 W=4 T=13 · hash
      = 32-bit toy mixer
    </div>
    <div class="p" v-else>
      hypertree 2 layers × height 2 · FORS k=3 a=2 · WOTS+C V=4 W=4 T=7 · hash =
      24-bit toy mixer
    </div>
    <div id="legend">
      <span class="tri" style="--c: var(--cyan)">Alice reveals</span>
      <span style="--c: var(--mag)">Bob computes</span>
      <span style="--c: var(--lime)">chain step Alice walks, stays secret</span>
      <span class="hex" style="--c: var(--lime)">public key</span>
      <span class="sq" style="--c: var(--amber)"
        >revealed by an earlier sig</span
      >
      <span style="--c: #2b3f8a">exists, unused</span>
    </div>
  </header>
</template>
