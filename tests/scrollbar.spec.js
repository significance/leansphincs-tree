import { test, expect } from "./browser";
import { existsSync } from "node:fs";
test.use({
  launchOptions: {
    executablePath:
      process.env.CHROMIUM_PATH ||
      (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
    ignoreDefaultArgs: ["--hide-scrollbars"],
  },
});
test("layouts keep both tab strips pinned while the verifier scrolls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await page.getByRole("tab", { name: "EXPLAIN" }).click();
  await page.getByRole("tab", { name: "VERIFY" }).click();
  const panel = page.locator("#panel-VERIFY");
  const tabs = page.getByRole("tablist");
  const positions = () =>
    tabs.evaluateAll((elements) =>
      elements.map((e) => e.getBoundingClientRect().top),
    );
  const before = await positions();
  expect(before).toHaveLength(2);
  await expect(page.locator("#side")).toHaveScreenshot("scrollbar.png");
  await panel.hover();
  await page.mouse.wheel(0, 1800);
  await expect
    .poll(() =>
      panel.evaluate((e) => e.scrollHeight - e.clientHeight - e.scrollTop),
    )
    .toBeLessThan(1);
  expect(await positions()).toEqual(before);
});
