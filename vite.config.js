import { defineConfig } from "vitest/config";
import vue from "@vitejs/plugin-vue";
export default defineConfig({
  // Relative asset URLs, so the build works at a domain root and under /bzz/<ref>/.
  base: "./",
  plugins: [vue()],
  build: { license: { fileName: "THIRD-PARTY-LICENSES.md" } },
  test: { include: ["src/**/*.test.js"] },
});
