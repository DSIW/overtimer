import { test, expect } from "@playwright/test";

test.describe("Home", () => {
  test("shows 8 hours as default", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("08:00:00")).toBeVisible();
  });

  test("contains start button", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("button").first()).toHaveText("Start");
  });

  test("reduces work time after running timer", async ({ page }) => {
    await page.goto("/");
    await page.locator("button").first().click();
    await page.waitForTimeout(1000);
    await page.locator("button").first().click();
    await expect(page.getByText("07:59")).toBeVisible();
  });
});

test.describe("App icons", () => {
  test("every linked and manifest icon exists", async ({ page, request }) => {
    await page.goto("/");
    const linked = await page
      .locator('link[rel="icon"], link[rel="apple-touch-icon"]')
      .evaluateAll((links) => links.map((link) => link.getAttribute("href")!));
    const manifest = await (await request.get("/manifest.json")).json();
    const icons = manifest.icons.map((icon: { src: string }) => `/${icon.src}`);

    expect(linked.length).toBeGreaterThan(0);
    for (const url of [...linked, ...icons]) {
      expect((await request.get(url)).status(), url).toBe(200);
    }
  });
});
