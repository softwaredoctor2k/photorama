const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";
const resolveApiBase = () => {
    const configuredBase = API_BASE;
    if (typeof window === "undefined") {
        return configuredBase;
    }
    try {
        const url = new URL(configuredBase);
        const isLoopbackHost = url.hostname === "localhost" || url.hostname === "127.0.0.1";
        const browserIsLoopback = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
        if (isLoopbackHost && browserIsLoopback) {
            url.hostname = window.location.hostname;
        }
        return url.toString().replace(/\/$/, "");
    }
    catch {
        return configuredBase;
    }
};
const RESOLVED_API_BASE = resolveApiBase();
const request = async (path, init) => {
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
        return (await response.blob());
    }
    return (await response.json());
};
export const api = {
    getBootstrapStatus: () => request("/api/admin/bootstrap/status"),
    listPlayers: (search) => request(`/api/players${search ? `?q=${encodeURIComponent(search)}` : ""}`),
    bootstrapRegister: (payload) => request("/api/admin/bootstrap/register", {
        method: "POST",
        body: JSON.stringify(payload)
    }),
    login: (payload) => request("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(payload)
    }),
    logout: () => request("/api/auth/logout", {
        method: "POST"
    }),
    getMe: () => request("/api/auth/me"),
    listTournaments: () => request("/api/tournaments"),
    getTournament: (id) => request(`/api/tournaments/${id}`),
    listTournamentAdmins: () => request("/api/admin/tournament-admins"),
    createTournamentAdmin: (payload) => request("/api/admin/tournament-admins", {
        method: "POST",
        body: JSON.stringify(payload)
    }),
    approveTournamentAdmin: (id) => request(`/api/admin/tournament-admins/${id}/approve`, {
        method: "POST"
    }),
    rejectTournamentAdmin: (id) => request(`/api/admin/tournament-admins/${id}/reject`, {
        method: "POST"
    }),
    resetTournamentAdminPassword: (id, password) => request(`/api/admin/tournament-admins/${id}/reset-password`, {
        method: "POST",
        body: JSON.stringify({ password })
    }),
    replaceTournamentAssignments: (id, tournamentIds) => request(`/api/admin/tournament-admins/${id}/assignments`, {
        method: "POST",
        body: JSON.stringify({ tournamentIds })
    }),
    updateTournament: (id, payload) => request(`/api/tournaments/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload)
    }),
    createTournament: (payload) => request("/api/tournaments", {
        method: "POST",
        body: JSON.stringify(payload)
    }),
    addPlayer: (tournamentId, payload) => request(`/api/tournaments/${tournamentId}/players`, {
        method: "POST",
        body: JSON.stringify(payload)
    }),
    updatePlayer: (playerId, payload) => request(`/api/players/${playerId}`, {
        method: "PATCH",
        body: JSON.stringify(payload)
    }),
    addTeam: (tournamentId, payload) => request(`/api/tournaments/${tournamentId}/teams`, {
        method: "POST",
        body: JSON.stringify(payload)
    }),
    addAdhocMatch: (tournamentId, payload) => request(`/api/tournaments/${tournamentId}/adhoc-matches`, {
        method: "POST",
        body: JSON.stringify(payload)
    }),
    updateTeam: (teamId, payload) => request(`/api/teams/${teamId}`, {
        method: "PATCH",
        body: JSON.stringify(payload)
    }),
    planFixtures: (tournamentId, payload) => request(`/api/tournaments/${tournamentId}/plan-fixtures`, {
        method: "POST",
        body: JSON.stringify(payload ?? {})
    }),
    generateFixtures: (tournamentId, payload) => request(`/api/tournaments/${tournamentId}/generate-fixtures`, {
        method: "POST",
        body: JSON.stringify(payload ?? {})
    }),
    saveScore: (matchId, payload) => request(`/api/matches/${matchId}/score`, {
        method: "POST",
        body: JSON.stringify(payload)
    }),
    rescheduleMatch: (matchId, scheduledAt) => request(`/api/matches/${matchId}/schedule`, {
        method: "PATCH",
        body: JSON.stringify({ scheduledAt })
    }),
    getLiveScore: (matchId) => request(`/api/matches/${matchId}/live-score`),
    addLiveScoreEvent: (matchId, payload) => request(`/api/matches/${matchId}/live-score/events`, {
        method: "POST",
        body: JSON.stringify(payload)
    }),
    getPlayerStats: (tournamentId) => request(`/api/tournaments/${tournamentId}/player-stats`),
    getOverallPlayerStats: (playerId) => request(`/api/players/${playerId}/overall-stats`),
    getStandings: (tournamentId) => request(`/api/tournaments/${tournamentId}/standings`),
    getShareable: (tournamentId, kind) => request(`/api/tournaments/${tournamentId}/shareables/${kind}`)
};
