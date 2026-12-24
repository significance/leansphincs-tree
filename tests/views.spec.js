import { test, expect } from "./browser";

// Capture actual scroll positions, retaining the pinned controls in every frame.
async function capture(page, mode, device, name) {
  const phone = device === "phone";
  const scrollport = phone
    ? page.locator("html")
    : page.locator('[role="tabpanel"]:visible').last();
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready);
  const { height, limit } = await scrollport.evaluate((el) => ({
    height: el.clientHeight,
    limit: el.scrollHeight - el.clientHeight,
  }));
  expect(height).toBeGreaterThan(100);
  const steps = Math.ceil(limit / (height * 0.9));
  for (let i = 0; i <= steps; i++) {
    const y = steps ? Math.round((limit * i) / steps) : 0;
    await scrollport.evaluate((el, y) => (el.scrollTop = y), y);
    await expect.poll(() => scrollport.evaluate((el) => el.scrollTop)).toBe(y);
    const path = [
      "views",
      mode + "-" + device + "-" + name + "-" + (i + 1) + ".png",
    ];
    if (phone) await expect(page).toHaveScreenshot(path);
    else await expect(page.locator("#side")).toHaveScreenshot(path);
  }
  expect(
    await scrollport.evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
}

for (const mode of ["toy", "midi", "full"]) {
  for (const device of ["desktop", "phone"]) {
    test(
      "layouts for every " + mode + " tab and scroll position on " + device,
      async ({ page }) => {
        test.setTimeout(120000);
        const full = mode === "full";
        await page.setViewportSize(
          device === "phone"
            ? { width: 390, height: 844 }
            : { width: 1440, height: 824 },
        );
        if (!full)
          await page.addInitScript(() => {
            let seed = 42;
            Math.random = () =>
              (seed = (seed * 16807) % 2147483647) / 2147483647;
          });
        const settle = async () => {
          if (full)
            await expect(page.getByTestId("verification")).toContainText(
              "Verified",
              { timeout: 30000 },
            );
          else
            await expect(page.locator("#svg")).toHaveAttribute(
              "data-settled",
              "true",
              { timeout: 15000 },
            );
        };
        const tab = async (name) =>
          page.getByRole("tab", { name, exact: true }).click();
        const snap = (name) => capture(page, mode, device, name);
        await page.goto("/?profile=" + mode);
        await settle();
        await snap("01-sig");
        if (full) await page.locator(".chain").first().click();
        else await page.locator('#svg [data-id="m1r"]').click();
        await snap("02-inspect");
        await tab("EXPLAIN");
        const stages = ["SIGN", "VERIFY", ...(full ? ["BYTES"] : []), "BDAY"];
        for (const [i, name] of stages.entries()) {
          await tab(name);
          await snap("0" + (3 + i) + "-" + name.toLowerCase());
        }
        const step = (n) => String(3 + stages.length + n).padStart(2, "0");
        await tab("LOG");
        await snap(step(0) + "-empty");
        for (let i = 0; i < 3; i++) {
          if (i > 0) {
            await page
              .getByRole("button", { name: "bit " + (i - 1), exact: true })
              .click();
            await settle();
          }
          await page.getByRole("button", { name: "Sign & remember" }).click();
        }
        await settle();
        await expect(page.locator(".log li")).toHaveCount(3);
        await snap(step(1) + "-log");
        await page.getByRole("button", { name: "+ Details" }).first().click();
        await snap(step(2) + "-record");
      },
    );
  }
}
