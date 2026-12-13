import { expect, test, type Page } from "@playwright/test";

async function mockCoronations(page: Page) {
  await page.route("**/api/coronations", async (route) => {
    const request = route.request();
    if (request.method() === "POST") {
      const body = request.postDataJSON() as { delta?: number };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ count: 7 + (body.delta ?? 0), version: 2, duplicate: false }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ count: 7, version: 2 }),
    });
  });
}

async function litPixels(page: Page, x: number, y: number) {
  return page.evaluate(
    ([cx, cy]) => {
      const canvas = document.querySelector("canvas");
      if (!canvas) return -1;
      const ctx = canvas.getContext("2d");
      if (!ctx) return -1;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = Math.round(90 * dpr);
      const data = ctx.getImageData(Math.max(0, Math.round(cx * dpr - size / 2)), Math.max(0, Math.round(cy * dpr - size / 2)), size, size).data;
      let lit = 0;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] > 12) lit += 1;
      }
      return lit;
    },
    [x, y],
  );
}

async function zoneCenter(page: Page) {
  const box = await page.locator("[data-fire-zone]").first().boundingBox();
  if (!box) throw new Error("fire zone not found");
  return { x: box.x + box.width * 0.45, y: box.y + box.height * 0.62 };
}

test("cursor ignites only inside the fire zone when idle", async ({ page }) => {
  await mockCoronations(page);
  await page.goto("/");
  const zone = await zoneCenter(page);
  await page.mouse.move(zone.x, zone.y, { steps: 10 });
  await page.waitForTimeout(2600);
  expect(await litPixels(page, zone.x, zone.y)).toBeGreaterThan(40);
});

test("cursor idle outside the fire zone stays unlit", async ({ page }) => {
  await mockCoronations(page);
  await page.goto("/");
  const stage = await page.locator("article").boundingBox();
  if (!stage) throw new Error("stage not found");
  const x = stage.x + stage.width * 0.5;
  const y = stage.y + stage.height * 0.32;
  await page.mouse.move(x, y, { steps: 10 });
  await page.waitForTimeout(2600);
  expect(await litPixels(page, x, y)).toBe(0);
});

test("no canvas or flames under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await mockCoronations(page);
  await page.goto("/");
  await expect(page.locator("canvas")).toHaveCount(0);
});

test("flames stop while a dialog is open", async ({ page }) => {
  await mockCoronations(page);
  await page.goto("/");
  const zone = await zoneCenter(page);
  await page.getByRole("button", { name: "Pengaturan" }).click();
  await expect(page.locator("dialog[open]")).toBeVisible();
  await page.mouse.move(zone.x, zone.y, { steps: 10 });
  await page.waitForTimeout(1800);
  expect(await litPixels(page, zone.x, zone.y)).toBe(0);
});
