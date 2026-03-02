import { FixtureInput, GeneratedFixture, Participant } from "./types.js";

const nextPowerOfTwo = (value: number) => {
  let result = 1;
  while (result < value) {
    result *= 2;
  }
  return result;
};

const seedToNumber = (seed: string) =>
  Array.from(seed).reduce((accumulator, char) => accumulator + char.charCodeAt(0), 0) || 1;

const createRng = (seed: string) => {
  let state = seedToNumber(seed);

  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
};

const shuffleDeterministically = <T>(items: T[], seed: string) => {
  const result = [...items];
  const rng = createRng(seed);

  for (let index = result.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(rng() * (index + 1));
    [result[index], result[randomIndex]] = [result[randomIndex], result[index]];
  }

  return result;
};

const roundRobin = (
  entrants: Participant[],
  seed: string,
  isTeams: boolean,
  doubleRoundRobin = false
): GeneratedFixture[] => {
  const shuffled = shuffleDeterministically(entrants, seed);
  const hasBye = shuffled.length % 2 === 1;
  const list = hasBye ? [...shuffled, { id: "BYE", name: "BYE" }] : [...shuffled];
  const rounds = list.length - 1;
  const half = list.length / 2;
  const rotation = [...list];
  const fixtures: GeneratedFixture[] = [];

  for (let roundIndex = 0; roundIndex < rounds; roundIndex += 1) {
    for (let pairIndex = 0; pairIndex < half; pairIndex += 1) {
      const left = rotation[pairIndex];
      const right = rotation[rotation.length - 1 - pairIndex];

      if (left.id === "BYE" || right.id === "BYE") {
        const actual = left.id === "BYE" ? right : left;
        fixtures.push({
          stage: "LEAGUE",
          roundNumber: roundIndex + 1,
          byePlayerId: isTeams ? undefined : actual.id,
          isBye: true,
          winnerRef: actual.id
        });
        continue;
      }

      fixtures.push({
        stage: "LEAGUE",
        roundNumber: roundIndex + 1,
        ...(isTeams
          ? { homeTeamId: left.id, awayTeamId: right.id }
          : { homePlayerId: left.id, awayPlayerId: right.id }),
        isBye: false
      });
    }

    const fixed = rotation[0];
    const rotating = rotation.slice(1);
    rotating.unshift(rotating.pop() as Participant);
    rotation.splice(0, rotation.length, fixed, ...rotating);
  }

  if (!doubleRoundRobin) {
    return fixtures;
  }

  const reverseFixtures = fixtures
    .filter((fixture) => !fixture.isBye)
    .map((fixture) => ({
      ...fixture,
      roundNumber: fixture.roundNumber + rounds,
      homePlayerId: fixture.awayPlayerId,
      awayPlayerId: fixture.homePlayerId,
      homeTeamId: fixture.awayTeamId,
      awayTeamId: fixture.homeTeamId
    }));

  return [...fixtures, ...reverseFixtures];
};

const knockoutSingles = (players: Participant[], seed: string): GeneratedFixture[] => {
  const shuffled = shuffleDeterministically(players, seed);
  const bracketSize = nextPowerOfTwo(shuffled.length);
  const byes = bracketSize - shuffled.length;
  const fixtures: GeneratedFixture[] = [];
  const byeRecipients = shuffled.slice(0, byes);
  const remaining = shuffled.slice(byes);

  for (const player of byeRecipients) {
    fixtures.push({
      stage: "LEAGUE",
      roundNumber: 1,
      homePlayerId: player.id,
      byePlayerId: player.id,
      isBye: true,
      winnerRef: player.id
    });
  }

  for (let index = 0; index < remaining.length; index += 2) {
    fixtures.push({
      stage: "LEAGUE",
      roundNumber: 1,
      homePlayerId: remaining[index]?.id,
      awayPlayerId: remaining[index + 1]?.id,
      isBye: false
    });
  }

  let participantCount = bracketSize / 2;
  let roundNumber = 2;
  while (participantCount > 1) {
    for (let matchIndex = 0; matchIndex < participantCount / 2; matchIndex += 1) {
      fixtures.push({
        stage: "LEAGUE",
        roundNumber,
        isBye: false
      });
    }
    participantCount /= 2;
    roundNumber += 1;
  }

  return fixtures;
};

export const generateFixtures = (input: FixtureInput): GeneratedFixture[] => {
  if (input.format === "ROUND_ROBIN_SINGLES") {
    return roundRobin(input.players, input.randomSeed, false, input.doubleRoundRobin);
  }

  if (input.format === "ROUND_ROBIN_DOUBLES") {
    return roundRobin(input.teams, input.randomSeed, true, input.doubleRoundRobin);
  }

  return knockoutSingles(input.players, input.randomSeed);
};
