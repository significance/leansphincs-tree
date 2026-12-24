import { test, expect } from "./browser";
import { sizes } from "./sizes";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    let seed = 42;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  });
});

for (const [width, height] of sizes) {
  test(`MIDI layouts ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/?profile=midi");
    await expect(page.locator("#svg")).toHaveAttribute("data-settled", "true", {
      timeout: 15000,
    });
    await expect(page.locator("#bits button")).toHaveCount(16);
    await expect(page.locator(".part .values button")).toHaveCount(36);
    await expect(page.locator("#clashBtn")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await expect(page).toHaveScreenshot(["midi", `${width}x${height}.png`], {
      fullPage: true,
    });
  });
}

test("MIDI replay restores the message and both eight-chain explanations", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "MIDI" }).click();
  const bits = page.locator("#bits button");
  await bits.last().click();
  const original = await bits.allTextContents();
  await page.locator("#signBtn").click();
  await page.locator("#randBtn").click();
  expect(await bits.allTextContents()).not.toEqual(original);
  await page.locator("#tab-LOG").click();
  await page.locator(".replay").click();
  expect(await bits.allTextContents()).toEqual(original);
  await page.locator(".forget").click();
  await expect(page.locator(".log li")).toHaveCount(0);
  await page.locator("#tab-EXPLAIN").click();
  await expect(page.locator(".signing tbody tr")).toHaveCount(16);
  await page.locator("#tab-VERIFY").click();
  await expect(page.locator(".verifying tbody tr")).toHaveCount(16);
  await page.getByRole("link", { name: "FULL" }).click();
  await expect(page.getByRole("link", { name: "MIDI" })).toBeVisible();
});

test("MIDI Birthday clash lands a second message on the same leaf", async ({
  page,
}) => {
  await page.goto("/?profile=midi");
  await expect(page.locator("#svg")).toHaveAttribute("data-settled", "true", {
    timeout: 15000,
  });
  const bits = page.locator("#bits button");
  const original = await bits.allTextContents();
  await page.getByRole("button", { name: "Birthday clash" }).click();
  expect(await bits.allTextContents()).not.toEqual(original);
  await expect(page.locator("#route")).toContainText(
    "remembered 2 · clash r=2",
  );
  await expect(page.locator("#info h3")).toContainText("FORS tree 0 secret");
  // The earlier message's FORS secrets turn amber under the shared leaf.
  await expect
    .poll(() => page.locator('#svg path[fill="#ffb027"]').count())
    .toBeGreaterThan(0);
  await page.locator("#tab-EXPLAIN").click();
  await page.locator("#tab-BDAY").click();
  await expect(page.locator("#story")).toContainText(
    "Including this message, 2 distinct messages use leaf",
  );
  await expect(page.locator("#story")).toContainText("65,536 values");
  await page.locator("#tab-LOG").click();
  await expect(page.locator(".log li")).toHaveCount(2);
});
