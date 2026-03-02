import { describe, expect, it } from "vitest";
import { generateFixtures } from "../src/lib/fixtureGenerator.js";
import { generateSchedule } from "../src/lib/scheduler.js";
import { computeStandings } from "../src/lib/standings.js";

const players = Array.from({ length: 5 }).map((_, index) => ({
  id: `p${index + 1}`,
  name: `Player ${index + 1}`
}));

describe("fixture generation", () => {
  it("is deterministic for the same singles seed", () => {
    const first = generateFixtures({
      format: "ROUND_ROBIN_SINGLES",
      randomSeed: "fixed-seed",
      players,
      teams: []
    });
    const second = generateFixtures({
      format: "ROUND_ROBIN_SINGLES",
      randomSeed: "fixed-seed",
      players,
      teams: []
    });

    expect(first).toEqual(second);
  });

  it("changes when the seed changes", () => {
    const first = generateFixtures({
      format: "ROUND_ROBIN_SINGLES",
      randomSeed: "seed-a",
      players,
      teams: []
    });
    const second = generateFixtures({
      format: "ROUND_ROBIN_SINGLES",
      randomSeed: "seed-b",
      players,
      teams: []
    });

    expect(first).not.toEqual(second);
  });

  it("creates one bye per round for odd round robin player counts", () => {
    const fixtures = generateFixtures({
      format: "ROUND_ROBIN_SINGLES",
      randomSeed: "bye-seed",
      players,
      teams: []
    });

    const byeMatches = fixtures.filter((match) => match.isBye);
    expect(byeMatches).toHaveLength(5);
  });

  it("creates correct pair count for 4 player round robin", () => {
    const fixtures = generateFixtures({
      format: "ROUND_ROBIN_SINGLES",
      randomSeed: "rounds",
      players: players.slice(0, 4),
      teams: []
    });

    expect(fixtures).toHaveLength(6);
  });

  it("creates fixed-pair round robin doubles fixtures", () => {
    const teams = [
      { id: "t1", name: "A/B" },
      { id: "t2", name: "C/D" },
      { id: "t3", name: "E/F" },
      { id: "t4", name: "G/H" }
    ];
    const fixtures = generateFixtures({
      format: "ROUND_ROBIN_DOUBLES",
      randomSeed: "teams",
      players: [],
      teams
    });

    expect(fixtures.every((match) => Boolean(match.homeTeamId || match.isBye))).toBe(true);
    expect(fixtures).toHaveLength(6);
  });

  it("creates knockout first round for 4 players", () => {
    const fixtures = generateFixtures({
      format: "KNOCKOUT_SINGLES",
      randomSeed: "ko-4",
      players: players.slice(0, 4),
      teams: []
    });

    expect(fixtures.filter((match) => match.roundNumber === 1)).toHaveLength(2);
  });

  it("creates knockout first round for 8 players", () => {
    const fixtures = generateFixtures({
      format: "KNOCKOUT_SINGLES",
      randomSeed: "ko-8",
      players: Array.from({ length: 8 }).map((_, index) => ({
        id: `p${index}`,
        name: `P${index}`
      })),
      teams: []
    });

    expect(fixtures.filter((match) => match.roundNumber === 1)).toHaveLength(4);
  });

  it("creates byes for 10 player knockout", () => {
    const fixtures = generateFixtures({
      format: "KNOCKOUT_SINGLES",
      randomSeed: "ko-10",
      players: Array.from({ length: 10 }).map((_, index) => ({
        id: `p${index}`,
        name: `P${index}`
      })),
      teams: []
    });

    const roundOneByes = fixtures.filter((match) => match.roundNumber === 1 && match.isBye);
    expect(roundOneByes.length).toBeGreaterThan(0);
  });

  it("schedules across multiple allowed days", () => {
    const fixtures = generateFixtures({
      format: "ROUND_ROBIN_SINGLES",
      randomSeed: "schedule",
      players: Array.from({ length: 8 }).map((_, index) => ({
        id: `p${index}`,
        name: `P${index}`
      })),
      teams: []
    });

    const scheduled = generateSchedule({
      fixtures,
      startDate: new Date("2026-03-01T09:00:00.000Z"),
      courtCount: 1,
      matchDuration: 20,
      sessionMinutes: 60,
      daysOfWeek: ["SUN", "SAT"],
      windowStart: "09:00",
      windowEnd: "10:00"
    });

    const uniqueDates = new Set(scheduled.map((match) => match.scheduledAt.toISOString().slice(0, 10)));
    expect(uniqueDates.size).toBeGreaterThan(1);
  });
});

describe("standings", () => {
  const standingsPlayers = [
    { id: "p1", name: "Alice" },
    { id: "p2", name: "Bina" },
    { id: "p3", name: "Carla" }
  ];

  it("counts wins and losses", () => {
    const rows = computeStandings({
      participants: standingsPlayers,
      matches: [
        {
          id: "m1",
          homePlayerId: "p1",
          awayPlayerId: "p2",
          homeScore: 21,
          awayScore: 18,
          winnerRef: "p1",
          status: "LOCKED"
        }
      ]
    });

    expect(rows[0]?.participantId).toBe("p1");
    expect(rows[0]?.wins).toBe(1);
    expect(rows[2]?.losses).toBe(1);
  });

  it("uses point difference as the first tie breaker", () => {
    const rows = computeStandings({
      participants: standingsPlayers,
      matches: [
        {
          id: "m1",
          homePlayerId: "p1",
          awayPlayerId: "p2",
          homeScore: 21,
          awayScore: 10,
          winnerRef: "p1",
          status: "LOCKED"
        },
        {
          id: "m2",
          homePlayerId: "p3",
          awayPlayerId: "p2",
          homeScore: 21,
          awayScore: 19,
          winnerRef: "p3",
          status: "LOCKED"
        }
      ]
    });

    expect(rows[0]?.participantId).toBe("p1");
  });

  it("uses head to head for a two way tie", () => {
    const rows = computeStandings({
      participants: standingsPlayers.slice(0, 2),
      matches: [
        {
          id: "m1",
          homePlayerId: "p1",
          awayPlayerId: "p2",
          homeScore: 21,
          awayScore: 19,
          winnerRef: "p1",
          status: "LOCKED"
        }
      ]
    });

    expect(rows[0]?.participantId).toBe("p1");
  });

  it("ignores unplayed matches", () => {
    const rows = computeStandings({
      participants: standingsPlayers,
      matches: [
        {
          id: "m1",
          homePlayerId: "p1",
          awayPlayerId: "p2",
          homeScore: null,
          awayScore: null,
          winnerRef: null,
          status: "SCHEDULED"
        }
      ]
    });

    expect(rows.every((row) => row.played === 0)).toBe(true);
  });
});
