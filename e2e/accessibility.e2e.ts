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

test.beforeEach(async ({ page }) => {
  await mockCoronations(page);
});

test("club tabs follow roving tabindex and arrow-key activation", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Lihat detail pose kiri" }).click();
  const dialog = page.locator("dialog[open]");
  await expect(dialog).toBeVisible();

  const tabs = dialog.getByRole("tab");
  await expect(tabs).toHaveCount(5);
  await expect(tabs.nth(2)).toHaveAttribute("aria-selected", "true");
  await expect(tabs.nth(2)).toHaveAttribute("tabindex", "0");
  await expect(tabs.nth(0)).toHaveAttribute("tabindex", "-1");

  const panels = dialog.locator('[role="tabpanel"]');
  const panel2 = panels.nth(2);
  await expect(panels).toHaveCount(5);
  await expect(panel2).toBeVisible();
  await expect(panel2).toContainText("Dinamo Samarqand");
  await expect(panels.nth(0)).toBeHidden();

  await tabs.nth(2).focus();
  await page.keyboard.press("ArrowRight");
  await expect(tabs.nth(3)).toBeFocused();
  await expect(tabs.nth(3)).toHaveAttribute("aria-selected", "true");
  await expect(panels.nth(3)).toBeVisible();

  await page.keyboard.press("ArrowLeft");
  await expect(tabs.nth(2)).toBeFocused();

  await page.keyboard.press("End");
  await expect(tabs.nth(4)).toBeFocused();
  await expect(tabs.nth(4)).toHaveAttribute("aria-selected", "true");

  await page.keyboard.press("Home");
  await expect(tabs.nth(0)).toBeFocused();
  await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");
});

const VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 390, height: 400 },
  { width: 768, height: 540 },
  { width: 1024, height: 600 },
  { width: 1440, height: 900 },
];

for (const viewport of VIEWPORTS) {
  test(`settings reachable at ${viewport.width}x${viewport.height}`, async ({ browser }) => {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    await mockCoronations(page);
    await page.goto("/");
    await page.getByRole("button", { name: "Pengaturan" }).click();
    const dialog = page.locator("dialog[open]");
    await expect(dialog).toBeVisible();

    const reset = dialog.getByRole("button", { name: /Reset awal/i });
    const legacy = dialog.getByRole("link", { name: /Kembali ke versi lawas/i });
    const close = dialog.getByRole("button", { name: "Balik ke poster" });

    for (const control of [reset, legacy, close]) {
      await control.scrollIntoViewIfNeeded();
      await expect(control).toBeVisible();
    }

    const box = await dialog.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
    }
    await context.close();
  });
}

for (const viewport of [
  { width: 390, height: 844 },
  { width: 412, height: 915 },
]) {
  test(`mobile portrait fills viewport edge-to-edge on / and /lawas at ${viewport.width}x${viewport.height}`, async ({ browser }) => {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    await mockCoronations(page);

    for (const [route, selector] of [
      ["/", "article"],
      ["/lawas", "main"],
    ] as const) {
      await page.goto(route);
      const box = await page.locator(selector).boundingBox();
      expect(box).not.toBeNull();
      if (box) {
        expect(Math.round(box.x)).toBe(0);
        expect(Math.round(box.y)).toBe(0);
        expect(Math.round(box.width)).toBe(viewport.width);
        expect(Math.round(box.height)).toBe(viewport.height);
      }
      const scrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);
      expect(scrollHeight).toBeLessThanOrEqual(viewport.height);
    }

    await context.close();
  });
}
