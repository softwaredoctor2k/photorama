import { GeneratedFixture, ScheduledFixture } from "./types.js";

type ScheduleInput = {
  fixtures: GeneratedFixture[];
  startDate: Date;
  courtCount: number;
  matchDuration: number;
  sessionMinutes: number;
  daysOfWeek: string[];
  windowStart: string;
  windowEnd: string;
};

const dayMap = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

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

const getSlotCapacity = (sessionMinutes: number, windowStart: string, windowEnd: string, matchDuration: number) => {
  const start = parseTime(windowStart);
  const end = parseTime(windowEnd);
  const diff = end.hours * 60 + end.minutes - (start.hours * 60 + start.minutes);
  const usableMinutes = Math.min(sessionMinutes, diff);
  return Math.max(1, Math.floor(usableMinutes / matchDuration));
};

const nextAllowedDay = (from: Date, allowedDays: string[]) => {
  const current = new Date(from);
  for (let offset = 0; offset < 14; offset += 1) {
    const candidate = addMinutes(current, offset * 24 * 60);
    if (allowedDays.includes(dayMap[candidate.getDay()])) {
      return candidate;
    }
  }
  return current;
};

export const generateSchedule = (input: ScheduleInput): ScheduledFixture[] => {
  const slotsPerCourt = getSlotCapacity(
    input.sessionMinutes,
    input.windowStart,
    input.windowEnd,
    input.matchDuration
  );
  const matchesPerDay = slotsPerCourt * input.courtCount;
  const allowedDays = input.daysOfWeek.length > 0 ? input.daysOfWeek : [dayMap[input.startDate.getDay()]];
  let activeDay = nextAllowedDay(input.startDate, allowedDays);
  let slotWithinDay = 0;

  return input.fixtures.map((fixture, index) => {
    if (slotWithinDay >= matchesPerDay) {
      const nextDaySeed = addMinutes(activeDay, 24 * 60);
      activeDay = nextAllowedDay(nextDaySeed, allowedDays);
      slotWithinDay = 0;
    }

    const slotIndex = slotWithinDay;
    const slotNumber = Math.floor(slotWithinDay / input.courtCount);
    const courtNumber = (slotWithinDay % input.courtCount) + 1;
    const scheduledAt = addMinutes(toWindowDate(activeDay, input.windowStart), slotNumber * input.matchDuration);

    slotWithinDay += 1;

    return {
      ...fixture,
      slotIndex: index,
      courtNumber,
      scheduledAt
    };
  });
};
