import { Alert, Button, Card, CardContent, Chip, Stack, TextField, Typography } from "@mui/material";
import Grid from "@mui/material/Grid2";
import { ChangeEvent, useEffect, useMemo, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { api } from "../api/client";
import { GlobalPlayerRecord } from "../types";

export function PlayerDirectoryPage() {
  const [players, setPlayers] = useState<GlobalPlayerRecord[]>([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = async (query?: string) => {
    try {
      const nextPlayers = await api.listPlayers(query);
      setPlayers(nextPlayers);
      setError(null);
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const filteredPlayers = useMemo(() => players, [players]);

  const handleSearchChange = async (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const nextValue = event.target.value;
    setSearch(nextValue);
    await load(nextValue);
  };

  return (
    <Stack spacing={3}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        useFlexGap
      >
        <Stack spacing={0.5}>
          <Typography variant="h4">Player Directory</Typography>
          <Typography color="text.secondary">
            This page shows only players who opted in to share their stats on the global player page.
          </Typography>
        </Stack>
        <Button component={RouterLink} to="/tournaments" variant="outlined">
          Back to Tournaments
        </Button>
      </Stack>
      <TextField
        fullWidth
        label="Search Players"
        value={search}
        onChange={(event) => void handleSearchChange(event)}
        placeholder="Search by player name or email"
      />
      {error ? <Alert severity="error">{error}</Alert> : null}
      {filteredPlayers.length === 0 ? (
        <Alert severity="info">No shared player profiles found.</Alert>
      ) : (
        <Grid container spacing={2}>
          {filteredPlayers.map((player) => (
            <Grid key={player.playerId} size={{ xs: 12, md: 6 }}>
              <Card sx={{ height: "100%" }}>
                <CardContent>
                  <Stack spacing={1.5}>
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="flex-start"
                      flexWrap="wrap"
                      useFlexGap
                    >
                      <div>
                        <Typography variant="h6">{player.name}</Typography>
                        <Typography color="text.secondary">
                          {player.skillLevel} · {player.age} years
                        </Typography>
                        <Typography color="text.secondary">{player.email}</Typography>
                      </div>
                      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                        {player.isJunior ? <Chip size="small" color="secondary" label="Kid Player" /> : null}
                        <Chip size="small" color="success" label="Shared" />
                      </Stack>
                    </Stack>
                    <Typography color="text.secondary">
                      Tournaments: {player.tournaments.map((entry) => entry.name).join(", ")}
                    </Typography>
                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                      <Chip size="small" label={`Matches ${player.matchesPlayed}`} />
                      <Chip size="small" label={`Wins ${player.matchesWon}`} />
                      <Chip size="small" label={`Losses ${player.matchesLost}`} />
                      <Chip size="small" label={`Serve Mistakes ${player.serveMistakes}`} />
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      Points Won {player.pointsWon} · Points Lost {player.pointsLost} · Tracked Points {player.totalPointsWon}
                    </Typography>
                    {player.tournaments[0] ? (
                      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25}>
                        <Button
                          component={RouterLink}
                          to={`/tournaments/${player.tournaments[0].id}/players/${player.playerId}`}
                          variant="contained"
                          size="small"
                        >
                          Open Player Stats
                        </Button>
                        {player.isJunior ? (
                          <Button
                            component={RouterLink}
                            to={`/tournaments/${player.tournaments[0].id}/players/${player.playerId}/parent-zone`}
                            variant="outlined"
                            size="small"
                          >
                            Parent Zone
                          </Button>
                        ) : null}
                      </Stack>
                    ) : null}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Stack>
  );
}
