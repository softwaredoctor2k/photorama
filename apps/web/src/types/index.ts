export type TournamentFormat =
  | "ROUND_ROBIN_SINGLES"
  | "ROUND_ROBIN_DOUBLES"
  | "KNOCKOUT_SINGLES";

export type UserRole = "PLATFORM_ADMIN" | "TOURNAMENT_ADMIN";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
};

export type Tournament = {
  id: string;
  name: string;
  managerName?: string | null;
  location: string;
  startDate: string;
  endDate: string;
  format: TournamentFormat;
  scoringRules?: {
    pointsPerGame: number;
    bestOf: number;
  };
  courtCount: number;
  matchDuration: number;
  sessionMinutes: number;
  daysOfWeek: string[];
  startTime: string;
  endTime: string;
  randomSeed: string;
  adminPinHint?: string | null;
  players?: Player[];
  teams?: Team[];
  matches?: Match[];
};

export type Player = {
  id: string;
  tournamentId: string;
  name: string;
  age: number;
  isJunior: boolean;
  shareStatsPublic: boolean;
  skillLevel: string;
  phone: string;
  email?: string | null;
};

export type Team = {
  id: string;
  name: string;
  players?: Array<{
    id: string;
    playerId?: string;
    player: Player;
  }>;
};

export type ManualFixtureStage = "LEAGUE" | "SEMI" | "FINAL" | "THIRD_PLACE";
export type FixturesMode = "AUTO" | "MANUAL" | "HYBRID";

export type ManualFixtureEntry =
  | {
      id: string;
      stage: ManualFixtureStage;
      homeTeamId: string;
      awayTeamId: string;
      preferredDay?: number;
      preferredSlot?: number;
      locked?: boolean;
    }
  | {
      action: "REMOVE";
      matchKey: {
        stage: ManualFixtureStage;
        homeTeamId: string;
        awayTeamId: string;
      };
    };

export type Match = {
  id: string;
  stage?: ManualFixtureStage;
  roundNumber: number;
  slotIndex: number;
  courtNumber: number;
  scheduledAt: string;
  homePlayerId?: string | null;
  awayPlayerId?: string | null;
  homeTeamId?: string | null;
  awayTeamId?: string | null;
  byePlayerId?: string | null;
  homeScore?: number | null;
  awayScore?: number | null;
  winnerRef?: string | null;
  isBye: boolean;
  status: "SCHEDULED" | "COMPLETED" | "LOCKED";
};

export type RallyShotType =
  | "SMASH"
  | "DROP"
  | "NET"
  | "CLEAR"
  | "DRIVE"
  | "LIFT"
  | "PUSH"
  | "OTHER";

export type CourtZone =
  | "FRONT_LEFT"
  | "FRONT_CENTER"
  | "FRONT_RIGHT"
  | "MID_LEFT"
  | "MID_CENTER"
  | "MID_RIGHT"
  | "BACK_LEFT"
  | "BACK_CENTER"
  | "BACK_RIGHT";

export type LiveRallyEvent = {
  id: string;
  sequenceNumber: number;
  scoringSide: "HOME" | "AWAY";
  scoringPlayerId?: string | null;
  faultSide?: "HOME" | "AWAY" | null;
  faultPlayerId?: string | null;
  shotType: RallyShotType;
  courtZone: CourtZone;
  note?: string | null;
  createdAt: string;
  scoringPlayer?: Player | null;
  faultPlayer?: Player | null;
};

export type LiveScoreResponse = {
  match: Match;
  liveScore: {
    homeScore: number;
    awayScore: number;
  };
  events: LiveRallyEvent[];
};

export type PlayerStats = {
  playerId: string;
  totalPointsWon: number;
  totalTrackedShots: number;
  shotCounts: Record<RallyShotType, number>;
  shotPercentages: {
    smash: number;
    push: number;
    drop: number;
    clear: number;
    drive: number;
    lift: number;
    net: number;
    other: number;
  };
  serveMistakes: number;
};

export type OverallPlayerStats = PlayerStats & {
  comparedBy: "EMAIL" | "PLAYER";
  sourcePlayers: number;
  matchesPlayed: number;
  matchesWon: number;
  matchesLost: number;
  pointsWon: number;
  pointsLost: number;
};

export type GlobalPlayerRecord = {
  playerId: string;
  name: string;
  age: number;
  isJunior: boolean;
  skillLevel: string;
  email?: string | null;
  tournaments: Array<{
    id: string;
    name: string;
  }>;
  matchesPlayed: number;
  matchesWon: number;
  matchesLost: number;
  pointsWon: number;
  pointsLost: number;
  totalPointsWon: number;
  serveMistakes: number;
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

export type TournamentAdminRecord = {
  id: string;
  name: string;
  email: string;
  role: "TOURNAMENT_ADMIN";
  status: "PENDING" | "ACTIVE" | "DISABLED";
  approvedAt?: string | null;
  tournamentIds: string[];
  tournaments: Array<{
    id: string;
    name: string;
  }>;
};

export type FixturePlanningResult = {
  validationErrors: string[];
  schedulingConflicts: string[];
  fixturesSource: FixturesMode;
  leagueFixtures: Match[];
  dailySchedule: Array<{
    dayIndex: number;
    date: string;
    matches: Array<{
      id: string;
      stage: ManualFixtureStage;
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
};
