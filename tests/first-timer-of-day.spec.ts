import { test, expect, Page } from "@playwright/test";

interface SeedTimeLog {
  startTime: Date;
  endTime?: Date;
}

async function seedTimeLogs(page: Page, timeLogs: SeedTimeLog[]) {
  // The app creates and migrates the database on first load.
  await page.goto("/");
  await expect(page.getByText("08:00:00")).toBeVisible();

  await page.evaluate(async (records) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("OvertimerDatabase");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("timeLogs", "readwrite");
      for (const record of records) {
        tx.objectStore("timeLogs").add({
          startTime: new Date(record.startTime),
          endTime: record.endTime ? new Date(record.endTime) : undefined,
        });
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, timeLogs);

  await page.reload();
}

function yesterdayAt(hours: number, minutes = 0): Date {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

test.describe("First timer of the day", () => {
  test("can be started after a finished workday yesterday", async ({
    page,
  }) => {
    await seedTimeLogs(page, [
      { startTime: yesterdayAt(8), endTime: yesterdayAt(12) },
      { startTime: yesterdayAt(13), endTime: yesterdayAt(17) },
    ]);

    await expect(page.locator("button").first()).toHaveText("Start");
    await page.locator("button").first().click();

    await expect(page.locator("button").first()).toHaveText("Stop");
    await expect(page.getByText("08:00:00")).toBeHidden();
  });

  test("can be started after a timer was forgotten running yesterday", async ({
    page,
  }) => {
    await seedTimeLogs(page, [{ startTime: yesterdayAt(8) }]);

    // the forgotten timer is still running; stopping it ends it yesterday
    await expect(page.locator("button").first()).toHaveText("Stop");
    await page.locator("button").first().click();

    await expect(page.locator("button").first()).toHaveText("Start");
    await page.locator("button").first().click();

    await expect(page.locator("button").first()).toHaveText("Stop");
  });
});
