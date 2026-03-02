import {
  Alert,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography
} from "@mui/material";
import Grid from "@mui/material/Grid2";
import { useEffect, useMemo, useState } from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import { api } from "../api/client";
import { LiveScoringModal } from "../components/LiveScoringModal";
import { Match, OverallPlayerStats, PlayerStats, Tournament } from "../types";

const completedStatuses = new Set(["COMPLETED", "LOCKED"]);

export function ParentZonePage() {
  const { id = "", playerId = "" } = useParams();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [playerStats, setPlayerStats] = useState<PlayerStats[]>([]);
  const [overallStats, setOverallStats] = useState<OverallPlayerStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [adhocOpen, setAdhocOpen] = useState(false);
  const [liveScoringMatch, setLiveScoringMatch] = useState<Match | null>(null);
  const [form, setForm] = useState({
    trackingMode: "SINGLES" as "SINGLES" | "DOUBLES",
    opponentName: "",
    courtNumber: "1",
    playedAt: new Date().toISOString().slice(0, 16)
  });

  const load = async () => {
    try {
      const [nextTournament, nextStats, nextOverall] = await Promise.all([
        api.getTournament(id),
        api.getPlayerStats(id),
        api.getOverallPlayerStats(playerId)
      ]);
      setTournament(nextTournament);
      setPlayerStats(nextStats);
      setOverallStats(nextOverall);
      setError(null);
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  useEffect(() => {
    void load();
  }, [id, playerId]);

  const player = useMemo(
    () => (tournament?.players ?? []).find((entry) => entry.id === playerId) ?? null,
    [playerId, tournament?.players]
  );

  const tournamentStat = useMemo(
    () => playerStats.find((entry) => entry.playerId === playerId) ?? null,
    [playerId, playerStats]
  );

  const playerMatches = useMemo(() => {
    const matches = (tournament?.matches ?? []).filter(
      (match) => !match.isBye && (match.homePlayerId === playerId || match.awayPlayerId === playerId)
    );
    return matches
      .slice()
      .sort((left, right) => new Date(right.scheduledAt).getTime() - new Date(left.scheduledAt).getTime());
  }, [playerId, tournament?.matches]);

  const completedMatches = useMemo(
    () => playerMatches.filter((match) => completedStatuses.has(match.status)),
    [playerMatches]
  );

  const currentTournamentSummary = useMemo(() => {
    let pointsWon = 0;
    let pointsLost = 0;
    let matchesWon = 0;
    let matchesLost = 0;

    for (const match of completedMatches) {
      const onHome = match.homePlayerId === playerId;
      if (onHome) {
        pointsWon += match.homeScore ?? 0;
        pointsLost += match.awayScore ?? 0;
      } else {
        pointsWon += match.awayScore ?? 0;
        pointsLost += match.homeScore ?? 0;
      }

      if (match.winnerRef) {
        if (match.winnerRef === playerId) {
          matchesWon += 1;
        } else {
          matchesLost += 1;
        }
      }
    }

    return {
      matchesPlayed: completedMatches.length,
      matchesWon,
      matchesLost,
      pointsWon,
      pointsLost
    };
  }, [completedMatches, playerId]);

  const startParentScoring = async () => {
    if (!player || !form.opponentName.trim()) {
      return;
    }

    try {
      const uniqueBase = Date.now().toString();
      let match: Match;

      if (form.trackingMode === "SINGLES") {
        const opponent = await api.addPlayer(id, {
          name: form.opponentName.trim(),
          age: 18,
          isJunior: false,
          skillLevel: "External",
          phone: `9000${uniqueBase.slice(-6)}`,
          email: `external-${uniqueBase}@btm.local`
        });

        match = await api.addAdhocMatch(id, {
          stage: "LEAGUE",
          homePlayerId: playerId,
          awayPlayerId: opponent.id,
          courtNumber: Number(form.courtNumber),
          playedAt: new Date(form.playedAt).toISOString()
        });
      } else {
        const homeTeam = (tournament?.teams ?? []).find((team) =>
          (team.players ?? []).some((entry) => entry.player.id === playerId)
        );

        if (!homeTeam) {
          throw new Error("Create a doubles team for this kid first, then use Parent Zone doubles scoring.");
        }

        const opponentPlayerOne = await api.addPlayer(id, {
          name: `${form.opponentName.trim()} A`,
          age: 18,
          isJunior: false,
          skillLevel: "External",
          phone: `9100${uniqueBase.slice(-6)}`,
          email: `external-a-${uniqueBase}@btm.local`
        });
        const opponentPlayerTwo = await api.addPlayer(id, {
          name: `${form.opponentName.trim()} B`,
          age: 18,
          isJunior: false,
          skillLevel: "External",
          phone: `9200${uniqueBase.slice(-6)}`,
          email: `external-b-${uniqueBase}@btm.local`
        });
        const opponentTeam = await api.addTeam(id, {
          name: form.opponentName.trim(),
          playerIds: [opponentPlayerOne.id, opponentPlayerTwo.id]
        });

        match = await api.addAdhocMatch(id, {
          stage: "LEAGUE",
          homeTeamId: homeTeam.id,
          awayTeamId: opponentTeam.id,
          courtNumber: Number(form.courtNumber),
          playedAt: new Date(form.playedAt).toISOString()
        });
      }

      setAdhocOpen(false);
      await load();
      setLiveScoringMatch(match);
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  if (!tournament && !error) {
    return <Typography>Loading parent zone...</Typography>;
  }

  if (!player && tournament) {
    return (
      <Stack spacing={3}>
        <Alert severity="error">Player not found in this tournament.</Alert>
        <Button component={RouterLink} to={`/tournaments/${id}/players`} variant="outlined">
          Back to Players
        </Button>
      </Stack>
    );
  }

  if (player && !player.isJunior) {
    return (
      <Stack spacing={3}>
        <Alert severity="info">
          Parent Zone is only available for players marked as Kid / Junior Player.
        </Alert>
        <Stack direction="row" spacing={1.5}>
          <Button component={RouterLink} to={`/tournaments/${id}/players/${playerId}`} variant="outlined">
            Player Stats
          </Button>
          <Button component={RouterLink} to={`/tournaments/${id}/players`} variant="outlined">
            Back to Players
          </Button>
        </Stack>
      </Stack>
    );
  }

  return (
    <Stack spacing={3}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" useFlexGap>
        <Stack spacing={0.5}>
          <Typography variant="h4">Parent Zone</Typography>
          <Typography color="text.secondary">
            Start live scoring for {player?.name}, save the match as you track points, and review this player&apos;s performance.
          </Typography>
        </Stack>
        <Stack direction="row" spacing={1.5}>
          <Button component={RouterLink} to={`/tournaments/${id}/players/${playerId}`} variant="outlined">
            Player Stats
          </Button>
          <Button component={RouterLink} to={`/tournaments/${id}/players`} variant="outlined">
            Back to Players
          </Button>
        </Stack>
      </Stack>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Button variant="contained" onClick={() => setAdhocOpen(true)}>
        Start Parent Live Scoring
      </Button>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6">Tournament Stats</Typography>
              <Stack spacing={1} sx={{ mt: 1.5 }}>
                <Typography>Matches Played: {currentTournamentSummary.matchesPlayed}</Typography>
                <Typography>Matches Won: {currentTournamentSummary.matchesWon}</Typography>
                <Typography>Matches Lost: {currentTournamentSummary.matchesLost}</Typography>
                <Typography>Points Won: {currentTournamentSummary.pointsWon}</Typography>
                <Typography>Points Lost: {currentTournamentSummary.pointsLost}</Typography>
                <Typography>Serve Mistakes: {tournamentStat?.serveMistakes ?? 0}</Typography>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6">Overall Stats</Typography>
              <Stack spacing={1} sx={{ mt: 1.5 }}>
                <Typography>Matches Played: {overallStats?.matchesPlayed ?? 0}</Typography>
                <Typography>Matches Won: {overallStats?.matchesWon ?? 0}</Typography>
                <Typography>Matches Lost: {overallStats?.matchesLost ?? 0}</Typography>
                <Typography>Points Won: {overallStats?.pointsWon ?? 0}</Typography>
                <Typography>Points Lost: {overallStats?.pointsLost ?? 0}</Typography>
                <Typography>
                  Compared By: {overallStats?.comparedBy === "EMAIL" ? "Player email across tournaments" : "Current player only"}
                </Typography>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      <Card>
        <CardContent>
          <Typography variant="h6">Shot Comparison</Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            Tournament: Smash {tournamentStat?.shotPercentages.smash ?? 0}% · Drop{" "}
            {tournamentStat?.shotPercentages.drop ?? 0}% · Push {tournamentStat?.shotPercentages.push ?? 0}% · Net{" "}
            {tournamentStat?.shotPercentages.net ?? 0}%
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            Overall: Smash {overallStats?.shotPercentages.smash ?? 0}% · Drop{" "}
            {overallStats?.shotPercentages.drop ?? 0}% · Push {overallStats?.shotPercentages.push ?? 0}% · Net{" "}
            {overallStats?.shotPercentages.net ?? 0}%
          </Typography>
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <Typography variant="h6">Recent Matches</Typography>
          <Stack spacing={1.25} sx={{ mt: 1.5 }}>
            {playerMatches.length === 0 ? (
              <Typography color="text.secondary">No matches recorded for this player yet.</Typography>
            ) : (
              playerMatches.slice(0, 6).map((match) => {
                const opponent =
                  match.homePlayerId === playerId
                    ? (tournament?.players ?? []).find((entry) => entry.id === match.awayPlayerId)?.name ?? "TBD"
                    : (tournament?.players ?? []).find((entry) => entry.id === match.homePlayerId)?.name ?? "TBD";

                return (
                  <Card key={match.id} variant="outlined">
                    <CardContent sx={{ py: 1.5 }}>
                      <Typography fontWeight={700}>
                        vs {opponent}
                      </Typography>
                      <Typography color="text.secondary">
                        {new Date(match.scheduledAt).toLocaleString()} · {match.homeScore ?? "-"} : {match.awayScore ?? "-"} · {match.status}
                      </Typography>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </Stack>
        </CardContent>
      </Card>
      <Dialog open={adhocOpen} onClose={() => setAdhocOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Start Live Scoring For {player?.name}</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Stack spacing={2}>
            <TextField
              select
              fullWidth
              label="Tracking Format"
              value={form.trackingMode}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  trackingMode: event.target.value as "SINGLES" | "DOUBLES"
                }))
              }
            >
              <MenuItem value="SINGLES">Singles</MenuItem>
              <MenuItem value="DOUBLES">Doubles</MenuItem>
            </TextField>
            <TextField
              fullWidth
              label={form.trackingMode === "SINGLES" ? "Opponent Name" : "Opponent Team Name"}
              value={form.opponentName}
              onChange={(event) => setForm((current) => ({ ...current, opponentName: event.target.value }))}
            />
            <TextField
              fullWidth
              type="number"
              label="Court Number"
              value={form.courtNumber}
              onChange={(event) => setForm((current) => ({ ...current, courtNumber: event.target.value }))}
            />
            <TextField
              fullWidth
              type="datetime-local"
              label="Played At"
              InputLabelProps={{ shrink: true }}
              value={form.playedAt}
              onChange={(event) => setForm((current) => ({ ...current, playedAt: event.target.value }))}
            />
            <Alert severity="info">
              Live scoring saves each rally immediately. Enter a manual opponent name and the app will create a temporary opponent record for this tracked match.
            </Alert>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAdhocOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={() => void startParentScoring()}
            disabled={!form.opponentName.trim()}
          >
            Start Live Scoring
          </Button>
        </DialogActions>
      </Dialog>
      <LiveScoringModal
        open={Boolean(liveScoringMatch)}
        match={liveScoringMatch}
        tournament={tournament}
        onClose={() => setLiveScoringMatch(null)}
        onUpdated={load}
      />
    </Stack>
  );
}
