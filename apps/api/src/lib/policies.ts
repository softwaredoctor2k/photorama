export const platformAdminInitialized = (platformAdminCount: number) => platformAdminCount > 0;

export const canBootstrapRegister = (platformAdminCount: number, pinMatches: boolean) =>
  platformAdminCount === 0 && pinMatches;

export const canLoginStatus = (status: "PENDING" | "ACTIVE" | "DISABLED") => status === "ACTIVE";

export const canListTournamentAdmins = (role: "PLATFORM_ADMIN" | "TOURNAMENT_ADMIN") =>
  role === "PLATFORM_ADMIN";

export const visibleTournamentIds = (
  role: "PLATFORM_ADMIN" | "TOURNAMENT_ADMIN",
  allTournamentIds: string[],
  assignedTournamentIds: string[]
) => (role === "PLATFORM_ADMIN" ? allTournamentIds : allTournamentIds.filter((id) => assignedTournamentIds.includes(id)));
