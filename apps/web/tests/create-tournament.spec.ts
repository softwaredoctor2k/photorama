import { expect, test } from "@playwright/test";

test("creates a tournament from the wizard", async ({ page }) => {
  await page.route("**/api/auth/me", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        user: {
          id: "u1",
          name: "Platform Admin",
          email: "platform@example.com",
          role: "PLATFORM_ADMIN"
        }
      })
    });
  });

  await page.route("**/api/tournaments", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([])
      });
      return;
    }

    if (route.request().method() === "POST") {
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          id: "t1",
          name: "Weekend Smash",
          location: "Court Center",
          startDate: "2026-03-07T09:00:00.000Z",
          endDate: "2026-03-07T11:00:00.000Z",
          format: "ROUND_ROBIN_SINGLES",
          courtCount: 2,
          matchDuration: 20,
          sessionMinutes: 60,
          daysOfWeek: ["SAT"],
          startTime: "09:00",
          endTime: "10:00",
          randomSeed: "seed-1"
        })
      });
      return;
    }

    await route.continue();
  });

  await page.goto("/tournaments/new");
  await page.getByLabel("Tournament Name").fill("Weekend Smash");
  await page.getByLabel("Tournament Manager Name").fill("Platform Admin");
  await page.getByLabel("Location").fill("Court Center");
  await page.getByLabel("Start", { exact: true }).fill("2026-03-07T09:00");
  await page.getByLabel("End", { exact: true }).fill("2026-03-07T11:00");
  await page.getByTestId("create-tournament-submit").click();

  await expect(page).toHaveURL(/\/tournaments\//);
});
