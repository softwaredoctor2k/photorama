import {
  FixtureInput,
  FixtureModeValue,
  FixtureStageValue,
  GeneratedFixture,
  ManualFixtureEntry,
  ManualFixtureInput,
  PlannerResult,
  ScheduledFixture
} from "./types.js";
import { generateFixtures } from "./fixtureGenerator.js";

type PlannerInput = {
  format: FixtureInput["format"];
  randomSeed: string;
  players: FixtureInput["players"];
  teams: FixtureInput["teams"];
  startDate: Date;
  courtCount: number;
  matchDuration: number;
  sessionMinutes: number;
  daysOfWeek: string[];
  windowStart: string;
  windowEnd: string;
  fixturesMode: FixtureModeValue;
  manualFixtures?: ManualFixtureEntry[];
  maxMatchesPerTeamPerDay?: number;
  maxMatchesPerTeamTotal?: number;
  doubleRoundRobin?: boolean;
};

type InternalFixture = ScheduledFixture & {
  plannerId: string;
  source: "AUTO" | "MANUAL";
};

const dayMap = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const stageOrder: Record<FixtureStageValue, number> = {
  LEAGUE: 0,
  SEMI: 1,
  THIRD_PLACE: 2,
  FINAL: 3
};

const parseTime = (value: string) => {
  const [hours, minutes] = value.split(":").map(Number);
  return { hours, minutes };
};

const addMinutes = (date: Date, minutes: number) => new Date(date.getTime() + minutes * 60_000);

const toWindowDate = (baseDate: Date, time: string) => {
  const result = new Date(baseDate);
  const { hours, minutes } = parseTime(time);
  result.setHours(hours, minutes, 0, 0);
  return result;
};

const getSlotCapacity = (
  sessionMinutes: number,
  windowStart: string,
  windowEnd: string,
  matchDuration: number
) => {
  const start = parseTime(windowStart);
  const end = parseTime(windowEnd);
  const diff = end.hours * 60 + end.minutes - (start.hours * 60 + start.minutes);
  const usableMinutes = Math.min(sessionMinutes, diff);
  return Math.max(1, Math.floor(usableMinutes / matchDuration));
};

const nextAllowedDay = (from: Date, allowedDays: string[]) => {
  const current = new Date(from);
  for (let offset = 0; offset < 60; offset += 1) {
    const candidate = addMinutes(current, offset * 24 * 60);
    if (allowedDays.includes(dayMap[candidate.getDay()])) {
      return candidate;
    }
  }
  return current;
};

const stageKey = (
  stage: FixtureStageValue,
  homeTeamId?: string,
  awayTeamId?: string
) => `${stage}:${homeTeamId ?? ""}:${awayTeamId ?? ""}`;

const makeInternalFixture = (
  fixture: GeneratedFixture,
  plannerId: string,
  source: "AUTO" | "MANUAL"
): InternalFixture => ({
  ...fixture,
  stage: fixture.stage ?? "LEAGUE",
  plannerId,
  source,
  slotIndex: -1,
  courtNumber: 0,
  scheduledAt: new Date(0)
});

const normaliseManualFixtures = (
  manualFixtures: ManualFixtureEntry[],
  teamIds: Set<string>,
  validationErrors: string[]
) => {
  const seenIds = new Set<string>();
  const creates: ManualFixtureInput[] = [];
  const removals: Array<{ stage: FixtureStageValue; homeTeamId: string; awayTeamId: string }> = [];

  for (const fixture of manualFixtures) {
    if ("action" in fixture) {
      const { stage, homeTeamId, awayTeamId } = fixture.matchKey;
      removals.push({ stage, homeTeamId, awayTeamId });
      continue;
    }

    if (seenIds.has(fixture.id)) {
      validationErrors.push(`Duplicate manual fixture id "${fixture.id}".`);
      continue;
    }
    seenIds.add(fixture.id);

    if (!teamIds.has(fixture.homeTeamId)) {
      validationErrors.push(`Manual fixture "${fixture.id}" uses unknown home team "${fixture.homeTeamId}".`);
    }
    if (!teamIds.has(fixture.awayTeamId)) {
      validationErrors.push(`Manual fixture "${fixture.id}" uses unknown away team "${fixture.awayTeamId}".`);
    }
    if (fixture.homeTeamId === fixture.awayTeamId) {
      validationErrors.push(`Manual fixture "${fixture.id}" cannot pair a team against itself.`);
    }
    if (fixture.preferredDay != null && fixture.preferredDay < 0) {
      validationErrors.push(`Manual fixture "${fixture.id}" has an invalid preferred day.`);
    }
    if (fixture.preferredSlot != null && fixture.preferredSlot < 0) {
      validationErrors.push(`Manual fixture "${fixture.id}" has an invalid preferred slot.`);
    }

    creates.push(fixture);
  }

  return { creates, removals };
};

const buildFixtures = (input: PlannerInput, validationErrors: string[]): InternalFixture[] => {
  const teamIds = new Set(input.teams.map((team) => team.id));
  const manualFixtures = input.manualFixtures ?? [];
  const { creates, removals } = normaliseManualFixtures(manualFixtures, teamIds, validationErrors);
  const doubleRoundRobin = input.doubleRoundRobin ?? false;

  if (input.fixturesMode !== "AUTO" && input.teams.length === 0) {
    validationErrors.push("Manual and hybrid fixture modes require teams to be created first.");
  }

  const autoFixtures =
    input.fixturesMode === "MANUAL"
      ? []
      : generateFixtures({
          format: input.format,
          randomSeed: input.randomSeed,
          players: input.players,
          teams: input.teams,
          doubleRoundRobin
        }).map((fixture, index) => makeInternalFixture(fixture, `AUTO-${index + 1}`, "AUTO"));

  if (input.fixturesMode === "AUTO") {
    return autoFixtures;
  }

  const removalKeys = new Set(removals.map((item) => stageKey(item.stage, item.homeTeamId, item.awayTeamId)));

  let nextFixtures = autoFixtures.filter((fixture) => {
    if (!fixture.homeTeamId || !fixture.awayTeamId) {
      return true;
    }
    return !removalKeys.has(stageKey(fixture.stage ?? "LEAGUE", fixture.homeTeamId, fixture.awayTeamId));
  });

  for (const manualFixture of creates) {
    const candidate = makeInternalFixture(
      {
        stage: manualFixture.stage,
        roundNumber: manualFixture.stage === "LEAGUE" ? 1 : 99,
        homeTeamId: manualFixture.homeTeamId,
        awayTeamId: manualFixture.awayTeamId,
        isBye: false
      },
      manualFixture.id,
      "MANUAL"
    );
    candidate.preferredDay = manualFixture.preferredDay;
    candidate.preferredSlot = manualFixture.preferredSlot;
    candidate.locked = manualFixture.locked ?? false;

    const manualKey = stageKey(candidate.stage ?? "LEAGUE", candidate.homeTeamId, candidate.awayTeamId);
    const existingIndex = nextFixtures.findIndex(
      (fixture) =>
        stageKey(fixture.stage ?? "LEAGUE", fixture.homeTeamId, fixture.awayTeamId) === manualKey
    );

    if (input.fixturesMode === "HYBRID" && existingIndex >= 0) {
      nextFixtures[existingIndex] = {
        ...nextFixtures[existingIndex],
        preferredDay: candidate.preferredDay,
        preferredSlot: candidate.preferredSlot,
        locked: candidate.locked,
        plannerId: candidate.plannerId,
        source: "MANUAL"
      };
      continue;
    }

    nextFixtures.push(candidate);
  }

  return nextFixtures.sort((left, right) => {
    const stageDiff = stageOrder[(left.stage ?? "LEAGUE")] - stageOrder[(right.stage ?? "LEAGUE")];
    if (stageDiff !== 0) {
      return stageDiff;
    }
    return left.plannerId.localeCompare(right.plannerId);
  });
};

const buildDaySlots = (
  startDate: Date,
  allowedDays: string[],
  windowStart: string,
  matchDuration: number,
  totalDays: number
) => {
  const dates: Date[] = [];
  let activeDay = nextAllowedDay(startDate, allowedDays);
  for (let index = 0; index < totalDays; index += 1) {
    dates.push(activeDay);
    activeDay = nextAllowedDay(addMinutes(activeDay, 24 * 60), allowedDays);
  }

  return dates.map((date) => ({
    date,
    base: toWindowDate(date, windowStart),
    matchDuration
  }));
};

export const planFixtures = (input: PlannerInput): PlannerResult => {
  const validationErrors: string[] = [];
  const schedulingConflicts: string[] = [];
  const fixtures = buildFixtures(input, validationErrors);

  const slotsPerCourt = getSlotCapacity(
    input.sessionMinutes,
    input.windowStart,
    input.windowEnd,
    input.matchDuration
  );
  const matchesPerDay = slotsPerCourt * input.courtCount;
  const allowedDays = input.daysOfWeek.length > 0 ? input.daysOfWeek : [dayMap[input.startDate.getDay()]];
  const totalDays = Math.max(
    1,
    Math.max(
      fixtures.length,
      ...fixtures.map((fixture) => (fixture.preferredDay ?? 0) + 1)
    )
  );
  const days = buildDaySlots(input.startDate, allowedDays, input.windowStart, input.matchDuration, totalDays + 7);

  const occupiedSlots = new Set<string>();
  const occupiedTeamTimes = new Map<string, Set<string>>();
  const teamDailyCounts = new Map<string, Map<number, number>>();
  const teamTotalCounts = new Map<string, number>();

  const registerPlacement = (fixture: InternalFixture, dayIndex: number, slotIndex: number) => {
    const timeBucket = Math.floor(slotIndex / input.courtCount);
    const key = `${dayIndex}:${slotIndex}`;
    occupiedSlots.add(key);
    for (const teamId of [fixture.homeTeamId, fixture.awayTeamId]) {
      if (!teamId) {
        continue;
      }
      const timeKey = `${dayIndex}:${timeBucket}`;
      if (!occupiedTeamTimes.has(teamId)) {
        occupiedTeamTimes.set(teamId, new Set());
      }
      occupiedTeamTimes.get(teamId)?.add(timeKey);

      if (!teamDailyCounts.has(teamId)) {
        teamDailyCounts.set(teamId, new Map());
      }
      const dailyMap = teamDailyCounts.get(teamId)!;
      dailyMap.set(dayIndex, (dailyMap.get(dayIndex) ?? 0) + 1);

      teamTotalCounts.set(teamId, (teamTotalCounts.get(teamId) ?? 0) + 1);
    }

    fixture.slotIndex = dayIndex * matchesPerDay + slotIndex;
    fixture.courtNumber = (slotIndex % input.courtCount) + 1;
    fixture.scheduledAt = addMinutes(days[dayIndex].base, timeBucket * input.matchDuration);
  };

  const canPlace = (fixture: InternalFixture, dayIndex: number, slotIndex: number) => {
    const slotKey = `${dayIndex}:${slotIndex}`;
    if (occupiedSlots.has(slotKey)) {
      return "slot is already occupied";
    }

    const timeBucket = Math.floor(slotIndex / input.courtCount);
    for (const teamId of [fixture.homeTeamId, fixture.awayTeamId]) {
      if (!teamId) {
        continue;
      }
      const timeKey = `${dayIndex}:${timeBucket}`;
      if (occupiedTeamTimes.get(teamId)?.has(timeKey)) {
        return `team ${teamId} already has a match in that time slot`;
      }
      if (
        input.maxMatchesPerTeamPerDay != null &&
        (teamDailyCounts.get(teamId)?.get(dayIndex) ?? 0) >= input.maxMatchesPerTeamPerDay
      ) {
        return `team ${teamId} exceeds maxMatchesPerTeamPerDay`;
      }
      if (
        input.maxMatchesPerTeamTotal != null &&
        (teamTotalCounts.get(teamId) ?? 0) >= input.maxMatchesPerTeamTotal
      ) {
        return `team ${teamId} exceeds maxMatchesPerTeamTotal`;
      }
    }

    return null;
  };

  const placeOnSpecificDay = (fixture: InternalFixture, dayIndex: number) => {
    for (let slotIndex = 0; slotIndex < matchesPerDay; slotIndex += 1) {
      const reason = canPlace(fixture, dayIndex, slotIndex);
      if (!reason) {
        registerPlacement(fixture, dayIndex, slotIndex);
        return true;
      }
    }
    return false;
  };

  const exactLockedFixtures = fixtures.filter(
    (fixture) => fixture.locked && fixture.preferredDay != null && fixture.preferredSlot != null
  );
  for (const fixture of exactLockedFixtures) {
    if ((fixture.preferredSlot ?? 0) >= matchesPerDay) {
      schedulingConflicts.push(
        `Locked fixture "${fixture.plannerId}" requests slot ${fixture.preferredSlot}, but only ${matchesPerDay} slots exist per day.`
      );
      continue;
    }
    const reason = canPlace(fixture, fixture.preferredDay!, fixture.preferredSlot!);
    if (reason) {
      schedulingConflicts.push(`Locked fixture "${fixture.plannerId}" could not be placed exactly: ${reason}.`);
      continue;
    }
    registerPlacement(fixture, fixture.preferredDay!, fixture.preferredSlot!);
  }

  const dayLockedFixtures = fixtures.filter(
    (fixture) =>
      fixture.slotIndex < 0 &&
      fixture.locked &&
      fixture.preferredDay != null &&
      fixture.preferredSlot == null
  );
  for (const fixture of dayLockedFixtures) {
    if (!placeOnSpecificDay(fixture, fixture.preferredDay!)) {
      schedulingConflicts.push(
        `Locked fixture "${fixture.plannerId}" could not be placed within preferred day ${fixture.preferredDay}.`
      );
    }
  }

  const remainingFixtures = fixtures.filter((fixture) => fixture.slotIndex < 0);
  for (const fixture of remainingFixtures) {
    let placed = false;
    for (let dayIndex = fixture.preferredDay ?? 0; dayIndex < days.length; dayIndex += 1) {
      const slotStart =
        fixture.preferredDay === dayIndex && fixture.preferredSlot != null ? fixture.preferredSlot : 0;
      for (let slotIndex = slotStart; slotIndex < matchesPerDay; slotIndex += 1) {
        const reason = canPlace(fixture, dayIndex, slotIndex);
        if (!reason) {
          registerPlacement(fixture, dayIndex, slotIndex);
          placed = true;
          break;
        }
      }
      if (placed || fixture.locked) {
        break;
      }
    }

    if (!placed) {
      schedulingConflicts.push(`Could not schedule fixture "${fixture.plannerId}" without conflicts.`);
    }
  }

  const persistedFixtures = fixtures.filter((fixture) => fixture.slotIndex >= 0);
  const dailyScheduleMap = new Map<number, PlannerResult["dailySchedule"][number]>();
  for (const fixture of persistedFixtures) {
    const dayIndex = Math.floor(fixture.slotIndex / matchesPerDay);
    if (!dailyScheduleMap.has(dayIndex)) {
      dailyScheduleMap.set(dayIndex, {
        dayIndex,
        date: fixture.scheduledAt.toISOString().slice(0, 10),
        matches: []
      });
    }
    dailyScheduleMap.get(dayIndex)?.matches.push({
      id: fixture.plannerId,
      stage: fixture.stage ?? "LEAGUE",
      slotIndex: fixture.slotIndex,
      courtNumber: fixture.courtNumber,
      scheduledAt: fixture.scheduledAt.toISOString(),
      homePlayerId: fixture.homePlayerId,
      awayPlayerId: fixture.awayPlayerId,
      homeTeamId: fixture.homeTeamId,
      awayTeamId: fixture.awayTeamId,
      locked: fixture.locked
    });
  }

  const dailySchedule = Array.from(dailyScheduleMap.values()).sort((left, right) => left.dayIndex - right.dayIndex);
  for (const day of dailySchedule) {
    day.matches.sort((left, right) => left.slotIndex - right.slotIndex);
  }

  return {
    validationErrors,
    schedulingConflicts,
    fixturesSource: input.fixturesMode,
    leagueFixtures: persistedFixtures.filter((fixture) => fixture.stage === "LEAGUE"),
    dailySchedule,
    fixtures: persistedFixtures
  };
};
