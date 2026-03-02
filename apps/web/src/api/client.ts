import {
  AuthUser,
  CourtZone,
  FixturePlanningResult,
  GlobalPlayerRecord,
  LiveScoreResponse,
  Match,
  ManualFixtureEntry,
  OverallPlayerStats,
  Player,
  PlayerStats,
  RallyShotType,
  StandingRow,
  Team,
  Tournament,
  TournamentAdminRecord
} from "../types";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";
const resolveApiBase = () => {
  const configuredBase = API_BASE;

  if (typeof window === "undefined") {
    return configuredBase;
  }

  try {
    const url = new URL(configuredBase);
    const isLoopbackHost = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    const browserIsLoopback =
      window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";

    if (isLoopbackHost && browserIsLoopback) {
      url.hostname = window.location.hostname;
    }

    return url.toString().replace(/\/$/, "");
  } catch {
    return configuredBase;
  }
};

const RESOLVED_API_BASE = resolveApiBase();

const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const hasBody = Boolean(init?.body);
  const mergedHeaders = {
    ...(hasBody ? { "Content-Type": "application/json" } : {}),
    ...(init?.headers ?? {})
  };
  const response = await fetch(`${RESOLVED_API_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: mergedHeaders
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "Request failed");
  }

  if (response.headers.get("content-type")?.includes("image/png")) {
    return (await response.blob()) as T;
  }

  return (await response.json()) as T;
};

export const api = {
  getBootstrapStatus: () =>
    request<{ platformAdminInitialized: boolean }>("/api/admin/bootstrap/status"),
  listPlayers: (search?: string) =>
    request<GlobalPlayerRecord[]>(`/api/players${search ? `?q=${encodeURIComponent(search)}` : ""}`),
  bootstrapRegister: (payload: Record<string, unknown>) =>
    request<{ success: boolean; user: AuthUser }>("/api/admin/bootstrap/register", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  login: (payload: Record<string, unknown>) =>
    request<{ user: AuthUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  logout: () =>
    request<{ success: boolean }>("/api/auth/logout", {
      method: "POST"
    }),
  getMe: () => request<{ user: AuthUser }>("/api/auth/me"),
  listTournaments: () => request<Tournament[]>("/api/tournaments"),
  getTournament: (id: string) => request<Tournament>(`/api/tournaments/${id}`),
  listTournamentAdmins: () => request<TournamentAdminRecord[]>("/api/admin/tournament-admins"),
  createTournamentAdmin: (payload: Record<string, unknown>) =>
    request<TournamentAdminRecord>("/api/admin/tournament-admins", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  approveTournamentAdmin: (id: string) =>
    request<Record<string, unknown>>(`/api/admin/tournament-admins/${id}/approve`, {
      method: "POST"
    }),
  rejectTournamentAdmin: (id: string) =>
    request<Record<string, unknown>>(`/api/admin/tournament-admins/${id}/reject`, {
      method: "POST"
    }),
  resetTournamentAdminPassword: (id: string, password: string) =>
    request<{ success: boolean; userId: string; email: string }>(
      `/api/admin/tournament-admins/${id}/reset-password`,
      {
        method: "POST",
        body: JSON.stringify({ password })
      }
    ),
  replaceTournamentAssignments: (id: string, tournamentIds: string[]) =>
    request<{ success: boolean; tournamentIds: string[] }>(
      `/api/admin/tournament-admins/${id}/assignments`,
      {
        method: "POST",
        body: JSON.stringify({ tournamentIds })
      }
    ),
  updateTournament: (id: string, payload: Record<string, unknown>) =>
    request<Tournament>(`/api/tournaments/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload)
    }),
  createTournament: (payload: Record<string, unknown>) =>
    request<Tournament>("/api/tournaments", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  addPlayer: (tournamentId: string, payload: Record<string, unknown>) =>
    request<Player>(`/api/tournaments/${tournamentId}/players`, {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  updatePlayer: (playerId: string, payload: Record<string, unknown>) =>
    request<Player>(`/api/players/${playerId}`, {
      method: "PATCH",
      body: JSON.stringify(payload)
    }),
  addTeam: (tournamentId: string, payload: Record<string, unknown>) =>
    request<Team>(`/api/tournaments/${tournamentId}/teams`, {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  addAdhocMatch: (
    tournamentId: string,
    payload: {
      stage?: "LEAGUE" | "SEMI" | "FINAL" | "THIRD_PLACE";
      homePlayerId?: string;
      awayPlayerId?: string;
      homeTeamId?: string;
      awayTeamId?: string;
      courtNumber?: number;
      playedAt?: string;
    }
  ) =>
    request<Match>(`/api/tournaments/${tournamentId}/adhoc-matches`, {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  updateTeam: (teamId: string, payload: Record<string, unknown>) =>
    request<Team>(`/api/teams/${teamId}`, {
      method: "PATCH",
      body: JSON.stringify(payload)
    }),
  planFixtures: (
    tournamentId: string,
    payload?: {
      fixturesMode?: "AUTO" | "MANUAL" | "HYBRID";
      manualFixtures?: ManualFixtureEntry[];
      maxMatchesPerTeamPerDay?: number;
      maxMatchesPerTeamTotal?: number;
    }
  ) =>
    request<FixturePlanningResult>(`/api/tournaments/${tournamentId}/plan-fixtures`, {
      method: "POST",
      body: JSON.stringify(payload ?? {})
    }),
  generateFixtures: (
    tournamentId: string,
    payload?: {
      fixturesMode?: "AUTO" | "MANUAL" | "HYBRID";
      manualFixtures?: ManualFixtureEntry[];
      maxMatchesPerTeamPerDay?: number;
      maxMatchesPerTeamTotal?: number;
    }
  ) =>
    request<FixturePlanningResult>(`/api/tournaments/${tournamentId}/generate-fixtures`, {
      method: "POST",
      body: JSON.stringify(payload ?? {})
    }),
  saveScore: (matchId: string, payload: Record<string, unknown>) =>
    request<Match>(`/api/matches/${matchId}/score`, {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  rescheduleMatch: (matchId: string, scheduledAt: string) =>
    request<Match>(`/api/matches/${matchId}/schedule`, {
      method: "PATCH",
      body: JSON.stringify({ scheduledAt })
    }),
  getLiveScore: (matchId: string) =>
    request<LiveScoreResponse>(`/api/matches/${matchId}/live-score`),
  addLiveScoreEvent: (
    matchId: string,
    payload: {
      scoringSide: "HOME" | "AWAY";
      serverPlayerId?: string;
      receiverPlayerId?: string;
      scoringPlayerId?: string;
      faultSide?: "HOME" | "AWAY";
      faultPlayerId?: string;
      serveFault?: boolean;
      shotType: RallyShotType;
      courtZone: CourtZone;
      note?: string;
    }
  ) =>
    request<{ event: unknown; liveScore: { homeScore: number; awayScore: number } }>(
      `/api/matches/${matchId}/live-score/events`,
      {
        method: "POST",
        body: JSON.stringify(payload)
      }
    ),
  getPlayerStats: (tournamentId: string) =>
    request<PlayerStats[]>(`/api/tournaments/${tournamentId}/player-stats`),
  getOverallPlayerStats: (playerId: string) =>
    request<OverallPlayerStats>(`/api/players/${playerId}/overall-stats`),
  getStandings: (tournamentId: string) =>
    request<StandingRow[]>(`/api/tournaments/${tournamentId}/standings`),
  getShareable: (tournamentId: string, kind: "poster" | "fixtures" | "leaderboard") =>
    request<Blob>(`/api/tournaments/${tournamentId}/shareables/${kind}`)
};
