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

test.describe("Offline support", () => {
  // the build has to run next-pwa, otherwise there is no service worker
  test("registers a service worker", async ({ page }) => {
    await page.goto("/");
    const scope = await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      return new URL(registration.scope).pathname;
    });
    expect(scope).toBe("/");
  });

  test("loads without a network after the first visit", async ({
    page,
    context,
  }) => {
    await page.goto("/");
    await page.evaluate(() => navigator.serviceWorker.ready);
    // the second visit is served through the worker and fills its caches
    await page.reload();
    await expect(page.getByText("08:00:00")).toBeVisible();

    await context.setOffline(true);
    await page.reload();

    await expect(page.getByText("08:00:00")).toBeVisible();
  });
});
