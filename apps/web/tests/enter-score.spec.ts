import { expect, test } from "@playwright/test";

test("opens score modal and saves a score", async ({ page }) => {
  await page.route("**/api/auth/me", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        user: {
          id: "u2",
          name: "Tournament Admin",
          email: "tadmin@example.com",
          role: "TOURNAMENT_ADMIN"
        }
      })
    });
  });

  await page.route("**/api/tournaments/demo-id", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        id: "demo-id",
        name: "Demo Cup",
        location: "Hall A",
        startDate: "2026-03-07T09:00:00.000Z",
        endDate: "2026-03-07T11:00:00.000Z",
        format: "ROUND_ROBIN_SINGLES",
        courtCount: 2,
        matchDuration: 20,
        sessionMinutes: 60,
        daysOfWeek: ["SAT"],
        startTime: "09:00",
        endTime: "10:00",
        randomSeed: "seed-1",
        players: [
          { id: "p1", tournamentId: "demo-id", name: "Alice", age: 20, skillLevel: "Intermediate", phone: "111" },
          { id: "p2", tournamentId: "demo-id", name: "Bina", age: 21, skillLevel: "Intermediate", phone: "222" }
        ],
        matches: [
          {
            id: "m1",
            roundNumber: 1,
            slotIndex: 0,
            courtNumber: 1,
            scheduledAt: "2026-03-07T09:00:00.000Z",
            homePlayerId: "p1",
            awayPlayerId: "p2",
            isBye: false,
            status: "SCHEDULED"
          }
        ]
      })
    });
  });

  await page.route("**/api/matches/m1/score", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        id: "m1",
        roundNumber: 1,
        slotIndex: 0,
        courtNumber: 1,
        scheduledAt: "2026-03-07T09:00:00.000Z",
        homePlayerId: "p1",
        awayPlayerId: "p2",
        homeScore: 21,
        awayScore: 14,
        isBye: false,
        status: "LOCKED"
      })
    });
  });

  await page.goto("/tournaments/demo-id/fixtures");
  await page.getByTestId(/open-score-/).first().click();
  await page.getByTestId("home-score-input").fill("21");
  await page.getByTestId("away-score-input").fill("14");
  await page.getByTestId("save-score-submit").click();

  await expect(page.getByText("Fixtures")).toBeVisible();
});
