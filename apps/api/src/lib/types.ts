export type Participant = {
  id: string;
  name: string;
};

export type TournamentFormatValue =
  | "ROUND_ROBIN_SINGLES"
  | "ROUND_ROBIN_DOUBLES"
  | "KNOCKOUT_SINGLES";

export type MatchStatusValue = "SCHEDULED" | "COMPLETED" | "LOCKED";
export type FixtureModeValue = "AUTO" | "MANUAL" | "HYBRID";
export type FixtureStageValue = "LEAGUE" | "SEMI" | "FINAL" | "THIRD_PLACE";

export type AuditActionValue =
  | "CREATE_TOURNAMENT"
  | "GENERATE_FIXTURES"
  | "ENTER_SCORE"
  | "OVERRIDE_SCORE";

export type FixtureInput = {
  format: TournamentFormatValue;
  randomSeed: string;
  players: Participant[];
  teams: Participant[];
  doubleRoundRobin?: boolean;
};

export type GeneratedFixture = {
  stage?: FixtureStageValue;
  roundNumber: number;
  homePlayerId?: string;
  awayPlayerId?: string;
  homeTeamId?: string;
  awayTeamId?: string;
  byePlayerId?: string;
  isBye: boolean;
  winnerRef?: string;
};

export type ScheduledFixture = GeneratedFixture & {
  preferredDay?: number;
  preferredSlot?: number;
  locked?: boolean;
  slotIndex: number;
  courtNumber: number;
  scheduledAt: Date;
};

export type ManualFixtureInput = {
  id: string;
  stage: FixtureStageValue;
  homeTeamId: string;
  awayTeamId: string;
  preferredDay?: number;
  preferredSlot?: number;
  locked?: boolean;
};

export type ManualFixtureRemove = {
  action: "REMOVE";
  matchKey: {
    stage: FixtureStageValue;
    homeTeamId: string;
    awayTeamId: string;
  };
};

export type ManualFixtureEntry = ManualFixtureInput | ManualFixtureRemove;

export type PlannerResult = {
  validationErrors: string[];
  schedulingConflicts: string[];
  fixturesSource: FixtureModeValue;
  leagueFixtures: ScheduledFixture[];
  dailySchedule: Array<{
    dayIndex: number;
    date: string;
    matches: Array<{
      id: string;
      stage: FixtureStageValue;
      slotIndex: number;
      courtNumber: number;
      scheduledAt: string;
      homePlayerId?: string;
      awayPlayerId?: string;
      homeTeamId?: string;
      awayTeamId?: string;
      locked?: boolean;
    }>;
  }>;
  fixtures: ScheduledFixture[];
};

export type StandingsInputMatch = {
  id: string;
  homeScore: number | null;
  awayScore: number | null;
  winnerRef: string | null;
  status: MatchStatusValue;
  homePlayerId?: string | null;
  awayPlayerId?: string | null;
  homeTeamId?: string | null;
  awayTeamId?: string | null;
};

export type StandingRow = {
  participantId: string;
  name: string;
  played: number;
  wins: number;
  losses: number;
  pointsFor: number;
  pointsAgainst: number;
  pointDifference: number;
};
