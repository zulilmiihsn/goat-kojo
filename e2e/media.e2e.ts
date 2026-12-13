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

function trackAudio(page: Page) {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes(".mp3")) requests.push(request.url());
  });
  return requests;
}

test.beforeEach(async ({ page }) => {
  await mockCoronations(page);
  await page.route("**/joel-goal-call.mp3", async (route) => {
    await route.fulfill({ status: 200, contentType: "audio/mpeg", body: Buffer.from([]) });
  });
});

for (const route of ["/", "/lawas"]) {
  test(`no font preload or audio download before interaction on ${route}`, async ({ page }) => {
    const audioRequests = trackAudio(page);
    await page.goto(route);
    await page.waitForLoadState("networkidle");

    const fontPreloads = await page.evaluate(() => document.querySelectorAll('link[rel="preload"][as="font"]').length);
    expect(fontPreloads).toBe(0);
    expect(audioRequests).toHaveLength(0);
  });
}

test("ball click loads audio lazily when sound is on", async ({ page }) => {
  const audioRequests = trackAudio(page);
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(audioRequests).toHaveLength(0);

  await page.getByRole("button", { name: "Suara gol Joel Kojo" }).click();
  await expect.poll(() => audioRequests.length, { timeout: 8000 }).toBeGreaterThan(0);
});

test("ball click with sound off does not download audio", async ({ page }) => {
  const audioRequests = trackAudio(page);
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: "Matikan suara" }).click();
  await page.getByRole("button", { name: "Suara gol Joel Kojo" }).click();
  await page.waitForTimeout(900);
  expect(audioRequests).toHaveLength(0);
});
