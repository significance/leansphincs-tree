import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  workers: 4,
  // Screenshot baselines are local. Set VISUAL=1 to compare them.
  ignoreSnapshots: !process.env.VISUAL,
  snapshotPathTemplate: "{testDir}/../contact/{arg}{ext}",
  use: {
    baseURL: "http://127.0.0.1:4174",
    launchOptions: {
      executablePath:
        process.env.CHROMIUM_PATH ||
        (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
    },
    trace: "retain-on-failure",
  },
  webServer: {
    command:
      "npm run build && npm exec -- vite preview --host 127.0.0.1 --port 4174 --strictPort",
    url: "http://127.0.0.1:4174",
    reuseExistingServer: false,
  },
});
