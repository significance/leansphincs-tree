import { test, expect } from "./browser";
import { sizes } from "./sizes.js";

async function waitForDiagram(page) {
  await expect(page.locator("#svg")).toHaveAttribute("data-settled", "true", {
    timeout: 15000,
  });
}

for (const [width, height] of sizes) {
  test(`layouts ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => {
      let seed = 42;
      Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    });
    await page.goto("/");
    await expect(page.locator("#bits button")).toHaveCount(8);
    // Capture after D3's force simulation settles.
    await waitForDiagram(page);
    const stage = await page.locator("#stage").boundingBox();
    expect(await page.locator("#room").boundingBox()).toEqual(stage);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await expect(page).toHaveScreenshot(`${width}x${height}.png`, {
      fullPage: true,
    });

    const stageImage = page.locator("#stage");
    const toggle = page.getByRole("button", { name: "# Hashes" });
    const positions = () =>
      page
        .locator("#svg path")
        .evaluateAll((paths) =>
          paths.map((node) => node.getAttribute("transform")),
        );
    const before = await positions();
    await toggle.click();
    await page.mouse.move(0, 0);
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(await positions()).toEqual(before);
    const labels = page.locator(".hash-labels text");
    expect(await labels.count()).toBeGreaterThan(0);
    const overlaps = await labels.evaluateAll((items) => {
      const occupied = [
        ...document.querySelectorAll(
          "#svg path,#svg g:not(.hash-labels) > text,.hash-toggle",
        ),
      ].map((el) => el.getBoundingClientRect());
      return items
        .filter((item) => {
          const rect = item.getBoundingClientRect();
          const collision = occupied.some(
            (r) =>
              rect.left < r.right &&
              rect.right > r.left &&
              rect.top < r.bottom &&
              rect.bottom > r.top,
          );
          occupied.push(rect);
          return collision;
        })
        .map((node) => node.dataset.node);
    });
    expect(overlaps).toEqual([]);
    if (width === 1440 || width === 390)
      await expect(stageImage).toHaveScreenshot(`hashes-${width}.png`);
    await toggle.click();
    await expect(labels).toHaveCount(0);
  });
}

test("edit a bit, remember once and clear history", async ({ page }) => {
  await page.goto("/");
  const bit = page.getByRole("button", { name: "bit 0" });
  await expect(bit).toHaveAttribute("aria-pressed", "false");
  await bit.click();
  await expect(bit).toHaveAttribute("aria-pressed", "true");
  for (let i = 0; i < 2; i++) {
    await page.locator("#signBtn").click();
    await expect(page.locator("#route")).toContainText("remembered 1");
  }
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.locator("#clearBtn").click();
  await expect(page.locator("#route")).toContainText("remembered 1");
  page.once("dialog", (dialog) => dialog.accept());
  await page.locator("#clearBtn").click();
  await expect(page.locator("#route")).toContainText("remembered 0");
});

test("inspect the message node", async ({ page }) => {
  await page.goto("/");
  await waitForDiagram(page);
  await page.locator("#svg path").first().click();
  await expect(page.locator("#info h3")).toHaveText("Message");
});

test("keyboard edits keep focus and refresh the selected message", async ({
  page,
}) => {
  await page.goto("/");
  await waitForDiagram(page);
  await page.locator("#svg path").first().click();
  const bit = page.getByRole("button", { name: "bit 0" });
  await bit.focus();
  await page.keyboard.press("Space");
  await expect(bit).toBeFocused();
  await expect(page.locator("#info")).toContainText("11101011");
});

test("SIG values inspect graph nodes and tabs support arrow keys", async ({
  page,
}) => {
  await page.goto("/");
  const sig = page.getByRole("tab", { name: "SIG" });
  await expect(sig).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".values button")).toHaveCount(21);
  await page.locator(".values button").first().click();
  await expect(page.locator("#info h3")).toContainText("FORS tree 0");
  await sig.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "EXPLAIN" })).toBeFocused();
  await expect(page.locator("#story")).toBeVisible();
  await expect(page.locator("#info")).toBeHidden();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tabpanel", { name: "LOG" })).toContainText(
    "No saved sigs",
  );
});

test("log replays the sig and forgets only the chosen entry", async ({
  page,
}) => {
  await page.goto("/");
  const save = page.getByRole("button", { name: "Sign & remember" });
  await save.click();
  const first = await page.locator(".values button").allTextContents();
  await page.getByRole("button", { name: "bit 0" }).click();
  await save.click();
  await expect(page.locator(".values button")).not.toHaveText(first);
  await page.getByRole("tab", { name: "LOG" }).click();
  const replay = page.getByRole("button", { name: /^01101011/ });
  await replay.click();
  await expect(replay).toHaveAttribute("aria-current", "true");
  await expect(page.locator("#bits")).toHaveText("01101011");
  await expect(page.locator(".values button")).toHaveText(first);
  await expect(page.locator("#svg path").first()).toHaveAttribute(
    "stroke",
    "#fff",
  );
  await page.getByRole("button", { name: "Forget 01101011" }).click();
  await expect(page.locator(".log li")).toHaveCount(1);
  await expect(page.locator(".log")).toContainText("11101011");
  await expect(page.locator("#route")).toContainText("remembered 1");
});

test("layouts for SIG, EXPLAIN and LOG panels", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1080 });
  await page.goto("/");
  for (const name of ["SIG", "EXPLAIN", "LOG"]) {
    if (name === "LOG") {
      for (const i of [0, 1, 2]) {
        await page.locator("#signBtn").click();
        await page.locator("#bits button").nth(i).click();
      }
    }
    await page.getByRole("tab", { name }).click();
    if (name === "LOG") await page.locator(".replay").nth(1).click();
    await expect(page.locator("#side")).toHaveScreenshot(`panel-${name}.png`);
  }
});

test("phone replay brings the highlighted tree back into view", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await page.locator("#signBtn").click();
  await page.getByRole("button", { name: "bit 0" }).click();
  await page.getByRole("tab", { name: "LOG" }).click();
  await page.locator(".replay").click();
  await expect(page.locator("#svg")).toBeInViewport({ ratio: 0.99 });
});

test("layouts and navigation for EXPLAIN subtabs", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const stages = page.getByRole("tablist", { name: "Explanation stages" });
  await expect(stages).toBeHidden();
  await page.getByRole("tab", { name: "EXPLAIN" }).click();
  const story = page.locator("#story");
  const sign = stages.getByRole("tab", { name: "SIGN" });
  await expect(sign).toHaveAttribute("aria-selected", "true");
  await expect(story).toHaveScreenshot("walkthrough.png");
  await sign.press("ArrowRight");
  await expect(stages.getByRole("tab", { name: "VERIFY" })).toBeFocused();
  await expect(story).toHaveScreenshot("verify.png");
  await expect(
    story.getByRole("heading", { name: "Alice · Sign" }),
  ).toBeHidden();
  const values = story.locator(".signing tbody .hi");
  const before = await values.allTextContents();
  expect(before).toHaveLength(8);
  await expect(story.locator(".verifying tbody td:nth-child(2)")).toHaveText(
    before,
  );
  await page.getByRole("button", { name: "bit 0" }).click();
  // A message edit can leave the WOTS inputs unchanged. Check the message first.
  await expect(story).toContainText("11101011");
  await page.getByRole("button", { name: "bit 1" }).click();
  await expect(values).not.toHaveText(before);
  await expect(story.locator(".verifying tbody td:nth-child(2)")).toHaveText(
    await values.allTextContents(),
  );
  await stages.getByRole("tab", { name: "BDAY" }).click();
  await expect(story.getByRole("heading", { name: "Birthday" })).toBeVisible();
  await expect(story).toHaveScreenshot("bday.png");
  await page.getByRole("tab", { name: "LOG" }).click();
  await expect(stages).toBeHidden();
  await page.getByRole("tab", { name: "EXPLAIN" }).click();
  await expect(stages.getByRole("tab", { name: "BDAY" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});

test("layouts for expanded LOG preserve the live sig", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1080 });
  await page.goto("/");
  const words = await page.locator(".values button").allTextContents();
  expect(words).toHaveLength(21);
  await page.locator("#signBtn").click();
  await page.getByRole("button", { name: "bit 0" }).click();
  await page.locator("#signBtn").click();
  await page.locator("#tab-LOG").click();
  await page.getByRole("button", { name: "+ Details" }).first().click();
  await expect(page.locator(".record .words span")).toHaveText(words);
  await expect(page.locator(".record")).toContainText("107");
  await expect(page.locator("#bits")).toHaveText("11101011");
  await expect(page.locator("#side")).toHaveScreenshot("log-details.png");
  await page.getByRole("button", { name: "Forget 01101011" }).click();
  await expect(page.locator(".record")).toHaveCount(0);
  await expect(page.locator(".serial")).toHaveText("002");
});

test("hover previews one hash and click keeps it visible", async ({ page }) => {
  await page.goto("/");
  await waitForDiagram(page);
  const root = page.locator('#svg [data-id="m1r"]');
  const value = page.locator(".hash-labels text");
  await root.hover();
  await expect(value).toHaveText("cf5b9f");
  await root.click();
  await page.mouse.move(0, 0);
  await expect(value).toHaveText("cf5b9f");
});

test("Toy Random updates the bits and preserves the saved message", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#signBtn").click();
  await page.evaluate(() => {
    Math.random = () => 0.9;
  });
  await page.getByRole("button", { name: "Random message" }).click();
  await expect(page.locator("#bits")).toHaveText("11111111");
  await page.getByRole("tab", { name: "LOG" }).click();
  await expect(page.locator(".replay")).toContainText("01101011");
});

test("keyboard navigation wraps independently in the main and nested tabs", async ({
  page,
}) => {
  await page.goto("/");
  const primary = page.getByRole("tablist", { name: "Sig details" });
  await primary.getByRole("tab", { name: "SIG" }).press("ArrowLeft");
  await expect(primary.getByRole("tab", { name: "LOG" })).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  const stages = page.getByRole("tablist", { name: "Explanation stages" });
  await stages.getByRole("tab", { name: "SIGN" }).press("End");
  await expect(stages.getByRole("tab", { name: "BDAY" })).toBeFocused();
  await page.keyboard.press("Home");
  await expect(stages.getByRole("tab", { name: "SIGN" })).toBeFocused();
  await expect(primary.getByRole("tab", { name: "EXPLAIN" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});
