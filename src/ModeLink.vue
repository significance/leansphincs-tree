<script setup>
import { full, midi } from "./profile";
// Three fixed slots. The live mode keeps its place and fills in.
const modes = [
  { id: "toy", label: "TOY", href: "./", active: !midi && !full },
  { id: "midi", label: "MIDI", href: "?profile=midi", active: midi },
  { id: "full", label: "FULL", href: "?profile=full", active: full },
];
</script>
<template>
  <div class="identity">
    <strong>leanSPHINCS</strong>
    <nav aria-label="Mode">
      <a
        v-for="mode in modes"
        :key="mode.id"
        :href="mode.href"
        :data-mode="mode.id"
        :aria-current="mode.active ? 'page' : undefined"
        >{{ mode.label }}</a
      >
    </nav>
    <a
      class="source"
      href="https://github.com/significance/leansphincs-tree"
      aria-label="Source on GitHub"
      title="Source on GitHub"
      target="_blank"
      rel="noopener noreferrer"
    >
      <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
        <path
          fill="currentColor"
          d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656"
        />
      </svg>
    </a>
  </div>
</template>
<style scoped>
.identity {
  display: flex;
  align-items: center;
  gap: 12px;
  font: 600 12px var(--sans);
  letter-spacing: 0.06em;
}
strong {
  font-size: 16px;
  letter-spacing: 0.025em;
  color: var(--ink);
}
nav {
  display: grid;
  grid-template-columns: repeat(3, 50px);
  padding: 2px;
  gap: 2px;
  height: 34px;
  box-sizing: border-box;
  background: var(--panel);
  border: 1px solid #32466d;
  border-radius: 6px;
}
a {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--ink);
  border-radius: 4px;
  text-decoration: none;
}
a:hover,
a:focus-visible {
  color: var(--cyan);
}
a[aria-current="page"] {
  color: var(--cyan);
  background: #0a2b47;
  box-shadow: inset 0 0 0 1px #17859e;
}
.source {
  width: 28px;
  height: 34px;
  color: var(--muted, #a0b5dc);
}
@media (max-width: 370px) {
  .identity {
    gap: 8px;
    font-size: 11px;
  }
  nav {
    grid-template-columns: repeat(3, 44px);
  }
  strong {
    font-size: 14px;
  }
}
</style>
