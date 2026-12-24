import { test, expect } from "./browser";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { hexToBytes } from "@noble/hashes/utils.js";
import { sizes } from "./sizes";
import { verify } from "../src/standard/scheme";

async function verified(page) {
  await expect(page.getByTestId("verification")).toContainText("Verified", {
    timeout: 30000,
  });
}
async function openFull(page) {
  await page.goto("/?profile=full");
  await verified(page);
}
async function download(page) {
  const saved = page.waitForEvent("download");
  await page.getByRole("button", { name: /Save 6,772/ }).click();
  return readFile(await (await saved).path());
}
for (const width of [320, 390, 1440]) {
  test("mode links keep their three slots at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const slots = async () => {
      await page.evaluate(() => document.fonts.ready);
      const boxes = {};
      for (const mode of ["toy", "midi", "full"])
        boxes[mode] = await page.locator(`[data-mode=${mode}]`).boundingBox();
      return boxes;
    };
    const current = () =>
      page
        .locator('[data-mode][aria-current="page"]')
        .getAttribute("data-mode");
    await page.goto("/");
    const first = await slots();
    expect(await current()).toBe("toy");
    await page.getByRole("link", { name: "FULL" }).click();
    expect(await current()).toBe("full");
    expect(await slots()).toEqual(first);
    await page.getByRole("link", { name: "MIDI" }).click();
    expect(await current()).toBe("midi");
    expect(await slots()).toEqual(first);
    await page.getByRole("link", { name: "TOY" }).click();
    expect(await current()).toBe("toy");
  });
}

test("Full layouts show the verified tree and inspect one chain on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openFull(page);
  await expect(page.locator(".chain")).toHaveCount(120);
  await expect(page.locator(".opening")).toHaveCount(17);
  await expect(page.locator(".readout")).toContainText("420735");

  await page.locator(".chain").first().click();
  await expect(page.locator(".selected")).toContainText("chain 0");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.mouse.move(0, 0);
  await expect(page).toHaveScreenshot("standard-phone.png", { fullPage: true });
  await page.getByRole("button", { name: "2×" }).click();
  expect(
    await page
      .locator(".viewport")
      .evaluate((e) => e.scrollWidth > e.clientWidth),
  ).toBe(true);
  const viewport = page.locator(".viewport");
  await viewport.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
    el.scrollLeft = el.scrollWidth;
  });
  await page.mouse.move(0, 0);
  await expect(viewport).toHaveScreenshot("full-zoom.png");
  await page.getByRole("button", { name: "Fit" }).click();
  await expect(page.locator(".viewport")).not.toHaveClass(/zoom/);
});

test("reference message downloads the exact reference sig", async ({
  page,
}) => {
  await openFull(page);
  const data = await download(page);
  expect(data.length).toBe(6772);
  expect(createHash("sha256").update(data).digest("hex")).toBe(
    "0f35114609e87795cbfaa6cdf7571200bd3e92fa9894ec1cbf7de69c0f3549f7",
  );
});

test("Random replaces the Full message and the downloaded sig verifies for those bytes", async ({
  page,
}) => {
  await openFull(page);
  const message = page.locator(".bytes");
  const initial = await message.textContent();
  const before = await page.getByTestId("digest").textContent();
  await page.getByRole("button", { name: "Random" }).click();
  await expect(message).not.toHaveText(initial);
  await verified(page);
  await expect(page.getByTestId("digest")).not.toHaveText(before);
  const m = hexToBytes(await message.textContent());
  const pk = hexToBytes(
    await page.locator(".record > code").first().textContent(),
  );
  const result = verify(pk, m, await download(page));
  expect(result?.digest).toBe(await page.getByTestId("digest").textContent());
  expect(String(result.index)).toBe(
    await page.locator(".readout strong").textContent(),
  );
});
test("rapid edits eventually publish only the final message", async ({
  page,
}) => {
  await openFull(page);
  for (const i of [0, 1, 1])
    await page.getByRole("button", { name: "bit " + i }).click();
  await expect(page.locator(".readout")).toContainText("449540", {
    timeout: 10000,
  });
});
test("Full log deduplicates, replays, and forgets without changing live bits", async ({
  page,
}) => {
  await openFull(page);
  const save = page.getByRole("button", { name: /Sign & remember/ });
  await save.click();
  await save.click();
  await page.getByRole("button", { name: "Byte 39" }).click();
  await page.getByRole("button", { name: "bit 7" }).click();
  await verified(page);
  await save.click();
  await page.getByRole("tab", { name: "LOG" }).click();
  await expect(page.locator(".log li")).toHaveCount(2);
  await page.getByRole("button", { name: "Replay sig 1" }).click();
  await verified(page);
  await expect(page.locator("#bits")).toHaveText("00100111");
  await page.getByRole("button", { name: "Forget sig 1" }).click();
  await expect(page.locator(".log li")).toHaveCount(1);
  await page.getByRole("tab", { name: "SIG" }).click();
  await expect(page.locator(".readout")).toContainText("420735");
});
test("Full FORS inspector returns to the top after scrolling", async ({
  page,
}) => {
  await openFull(page);
  await page.getByRole("button", { name: "FORS 0 opening 627" }).click();
  await expect(page.locator(".selected")).toContainText("FORS 0");
  await page
    .locator("#panel-SIG")
    .evaluate((el) => (el.scrollTop = el.scrollHeight));
  await page.locator(".chain").nth(45).click();
  await expect(page.locator(".selected")).toBeInViewport();
  await expect(page.locator(".selected")).toContainText("Layer 1");
});

test("Full layouts from the same verified message across all 12 viewports", async ({
  page,
}) => {
  test.setTimeout(90000);
  await openFull(page);
  for (const [width, height] of sizes) {
    await test.step(width + " × " + height, async () => {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect(page.locator("#stage")).toBeInViewport();
      const overflow = await page.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll("#side,[role=tabpanel]:not([hidden])"),
        ]
          .filter((el) => el.scrollWidth > el.clientWidth)
          .map((el) => el.id || "html"),
      );
      expect(overflow).toEqual([]);
      await expect(page).toHaveScreenshot(
        ["full", width + "x" + height + ".png"],
        { fullPage: true },
      );
    });
  }
});

test("Full worker failure leaves no old sig available for download", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.Worker = class {
      postMessage() {
        queueMicrotask(() => this.onmessage({ data: { error: "demo" } }));
      }
      terminate() {}
    };
  });
  await page.goto("/?profile=full");
  await expect(
    page.getByText("Worker stopped. Reload to retry."),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Sign & remember/ }),
  ).toBeDisabled();
  await expect(page.getByRole("button", { name: /Save 6,772/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Random" }).click();
  await expect(
    page.getByRole("button", { name: /Sign & remember/ }),
  ).toBeDisabled();
});

test("Full explanation follows keyboard selection and the current verified root", async ({
  page,
}) => {
  await openFull(page);
  const root = (
    await page.locator(".record > code").first().textContent()
  ).slice(40);
  await page.getByRole("tab", { name: "EXPLAIN" }).click();
  await page.getByRole("tab", { name: "SIGN" }).press("ArrowRight");
  await expect(page.getByRole("tab", { name: "VERIFY" })).toBeFocused();
  await expect(page.locator("#panel-VERIFY .li")).toHaveText(root);
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: "BDAY" })).toBeFocused();
  await expect(page.locator("#panel-BDAY")).toContainText(
    "No other saved message uses leaf 420735",
  );
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("tab", { name: "BYTES" })).toBeFocused();
  await expect(page.locator("#panel-BYTES dd")).toHaveCount(5);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "SIGN" })).toBeFocused();
});

test("Full Birthday clash signs two random messages on one hypertree leaf", async ({
  page,
}) => {
  test.setTimeout(120000);
  await page.addInitScript(() => {
    let seed = 7;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  });
  await openFull(page);
  const line = page.locator(".line");
  await page.getByRole("button", { name: "Birthday clash" }).click();
  await expect(line).toContainText("searching");
  await expect(
    page.getByRole("button", { name: "Birthday clash" }),
  ).toBeDisabled();
  await expect(line).toContainText(/found after [\d,]+/, { timeout: 90000 });
  await verified(page);
  const leaf = await page.locator(".readout strong").textContent();
  expect(leaf).not.toBe("420735");
  // Both phrases stay on one line each at every panel width.
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(() => document.fonts.ready);
    for (const span of await line.locator("> span").all())
      expect((await span.boundingBox()).height).toBeLessThan(20);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("button", { name: "Byte 0" }).click();
  await page.getByRole("button", { name: "bit 7" }).click();
  await verified(page);
  await expect(line).toContainText("saved 3");
  await expect(line).not.toContainText("found after");
  await page.getByRole("tab", { name: "LOG" }).click();
  await page.getByRole("button", { name: "Replay sig 3" }).click();
  await verified(page);
  await expect(line).toContainText("found after");
  await page.getByRole("tab", { name: "SIG" }).click();
  await expect(page.locator(".record > .am")).toContainText(
    "Shared with 1 earlier saved message",
  );
  await page.getByRole("tab", { name: "LOG" }).click();
  const leaves = page.locator(".log .route div:nth-child(2) b");
  await expect(leaves).toHaveText(["420735", leaf, leaf]);
  await expect(leaves.nth(1)).toHaveClass(/am/);
  await expect(leaves.nth(2)).not.toHaveClass(/am/);
  await page.getByRole("tab", { name: "EXPLAIN" }).click();
  await page.getByRole("tab", { name: "BDAY" }).click();
  await expect(page.locator("#panel-BDAY")).toContainText(
    "Including this message, 2 saved messages use leaf " + leaf,
  );
  await expect(page.locator("#panel-BDAY")).toContainText(
    /drew [\d,]+ random messages/,
  );
});
