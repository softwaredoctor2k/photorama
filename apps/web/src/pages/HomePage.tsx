import { Alert, Button, Card, CardContent, Stack, Typography } from "@mui/material";
import Grid from "@mui/material/Grid2";
import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { api } from "../api/client";
import { Tournament } from "../types";

export function HomePage() {
  const { user } = useAuth();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.listTournaments().then(setTournaments).catch((reason: Error) => setError(reason.message));
  }, []);

  const now = new Date();
  const liveTournaments = tournaments.filter((tournament) => {
    const start = new Date(tournament.startDate);
    const end = new Date(tournament.endDate);
    return start <= now && end >= now;
  });
  const upcomingTournaments = tournaments.filter((tournament) => new Date(tournament.startDate) > now);
  const completedTournaments = tournaments.filter((tournament) => new Date(tournament.endDate) < now);

  const renderTournamentSection = (title: string, items: Tournament[], emptyLabel: string) => (
    <Stack spacing={2}>
      <Typography variant="h5">{title}</Typography>
      {items.length === 0 ? (
        <Alert severity="info">{emptyLabel}</Alert>
      ) : (
        <Grid container spacing={2}>
          {items.map((tournament) => (
            <Grid key={tournament.id} size={{ xs: 12, md: 6 }}>
              <Card>
                <CardContent>
                  <Typography variant="h6">{tournament.name}</Typography>
                  <Typography color="text.secondary">Venue: {tournament.location}</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Format: {tournament.format.replaceAll("_", " ")}
                  </Typography>
                  <Typography color="text.secondary" sx={{ mt: 1 }}>
                    {new Date(tournament.startDate).toLocaleDateString()} to{" "}
                    {new Date(tournament.endDate).toLocaleDateString()}
                  </Typography>
                  <Button component={RouterLink} to={`/tournaments/${tournament.id}`} sx={{ mt: 2 }}>
                    Manage
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Stack>
  );

  return (
    <Stack spacing={3}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Stack spacing={0.5}>
          <Typography variant="h4">Tournament Directory</Typography>
          <Typography color="text.secondary">
            {user?.role === "PLATFORM_ADMIN"
              ? "Platform admin can view every tournament."
              : "Tournament admins only see assigned tournaments."}
          </Typography>
        </Stack>
        {user?.role === "PLATFORM_ADMIN" ? (
          <Button component={RouterLink} to="/admin/tournament-admins" variant="outlined">
            Manage Tournament Admins
          </Button>
        ) : null}
      </Stack>
      {error ? <Alert severity="error">{error}</Alert> : null}
      {renderTournamentSection(
        "Current Live Tournaments",
        liveTournaments,
        "No tournament is currently live."
      )}
      {renderTournamentSection(
        "Upcoming Tournaments",
        upcomingTournaments,
        "No upcoming tournaments are scheduled."
      )}
      {renderTournamentSection(
        "Completed Tournaments",
        completedTournaments,
        "No tournaments have been completed yet."
      )}
    </Stack>
  );
}
