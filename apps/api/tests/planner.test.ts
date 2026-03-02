import { describe, expect, it } from "vitest";
import { planFixtures } from "../src/lib/planner.js";

const baseInput = {
  format: "ROUND_ROBIN_DOUBLES" as const,
  randomSeed: "seed-1",
  players: [],
  teams: [
    { id: "t1", name: "Team 1" },
    { id: "t2", name: "Team 2" },
    { id: "t3", name: "Team 3" }
  ],
  startDate: new Date("2026-03-01T09:00:00.000Z"),
  courtCount: 1,
  matchDuration: 20,
  sessionMinutes: 60,
  daysOfWeek: ["SUN"],
  windowStart: "09:00",
  windowEnd: "10:00",
  fixturesMode: "MANUAL" as const,
  manualFixtures: []
};

describe("manual fixture planner", () => {
  it("returns validation errors for unknown teams", () => {
    const result = planFixtures({
      ...baseInput,
      manualFixtures: [
        {
          id: "m1",
          stage: "LEAGUE",
          homeTeamId: "missing",
          awayTeamId: "t2"
        }
      ]
    });

    expect(result.validationErrors[0]).toContain("unknown home team");
  });

  it("returns scheduling conflicts for overlapping locked fixtures", () => {
    const result = planFixtures({
      ...baseInput,
      manualFixtures: [
        {
          id: "m1",
          stage: "LEAGUE",
          homeTeamId: "t1",
          awayTeamId: "t2",
          preferredDay: 0,
          preferredSlot: 0,
          locked: true
        },
        {
          id: "m2",
          stage: "LEAGUE",
          homeTeamId: "t3",
          awayTeamId: "t2",
          preferredDay: 0,
          preferredSlot: 0,
          locked: true
        }
      ]
    });

    expect(result.schedulingConflicts.length).toBeGreaterThan(0);
  });

  it("supports hybrid remove overrides", () => {
    const result = planFixtures({
      ...baseInput,
      fixturesMode: "HYBRID",
      manualFixtures: [
        {
          action: "REMOVE",
          matchKey: {
            stage: "LEAGUE",
            homeTeamId: "t1",
            awayTeamId: "t2"
          }
        }
      ]
    });

    expect(
      result.leagueFixtures.some(
        (fixture) => fixture.homeTeamId === "t1" && fixture.awayTeamId === "t2"
      )
    ).toBe(false);
  });
});
