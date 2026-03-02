import { Alert, Button, Chip, Paper, Stack, Typography } from "@mui/material";
import Grid from "@mui/material/Grid2";
import { useEffect, useMemo, useState } from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import { api } from "../api/client";
import { Match, OverallPlayerStats, Player, PlayerStats, Team, Tournament } from "../types";

const completedStatuses = new Set(["COMPLETED", "LOCKED"]);

export function PlayerStatsPage() {
  const { id = "", playerId = "" } = useParams();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [playerStats, setPlayerStats] = useState<PlayerStats[]>([]);
  const [overallStats, setOverallStats] = useState<OverallPlayerStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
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

    void load();
  }, [id, playerId]);

  const player = useMemo(
    () => (tournament?.players ?? []).find((entry) => entry.id === playerId) ?? null,
    [playerId, tournament?.players]
  );

  const playerStat = useMemo(
    () => playerStats.find((entry) => entry.playerId === playerId) ?? null,
    [playerId, playerStats]
  );

  const playerTeamIds = useMemo(() => {
    const ids = new Set<string>();
    for (const team of tournament?.teams ?? []) {
      const hasPlayer = (team.players ?? []).some((entry) => entry.player.id === playerId);
      if (hasPlayer) {
        ids.add(team.id);
      }
    }
    return ids;
  }, [playerId, tournament?.teams]);

  const relevantMatches = useMemo(() => {
    if (!tournament) {
      return [];
    }

    return (tournament.matches ?? []).filter((match) => {
      if (match.isBye) {
        return false;
      }

      const directSingles =
        match.homePlayerId === playerId || match.awayPlayerId === playerId;
      const viaTeam =
        (match.homeTeamId && playerTeamIds.has(match.homeTeamId)) ||
        (match.awayTeamId && playerTeamIds.has(match.awayTeamId));

      return Boolean(directSingles || viaTeam);
    });
  }, [playerId, playerTeamIds, tournament]);

  const finalizedMatches = useMemo(
    () => relevantMatches.filter((match) => completedStatuses.has(match.status)),
    [relevantMatches]
  );

  const summary = useMemo(() => {
    let matchesWon = 0;
    let matchesLost = 0;
    let pointsWon = 0;
    let pointsLost = 0;

    for (const match of finalizedMatches) {
      const playerOnHomeSide =
        match.homePlayerId === playerId || (match.homeTeamId ? playerTeamIds.has(match.homeTeamId) : false);
      const playerOnAwaySide =
        match.awayPlayerId === playerId || (match.awayTeamId ? playerTeamIds.has(match.awayTeamId) : false);

      if (playerOnHomeSide) {
        pointsWon += match.homeScore ?? 0;
        pointsLost += match.awayScore ?? 0;
      } else if (playerOnAwaySide) {
        pointsWon += match.awayScore ?? 0;
        pointsLost += match.homeScore ?? 0;
      }

      if (match.winnerRef) {
        const winnerIsPlayer =
          match.winnerRef === playerId || playerTeamIds.has(match.winnerRef);
        if (winnerIsPlayer) {
          matchesWon += 1;
        } else {
          matchesLost += 1;
        }
      }
    }

    const sortedByTime = [...finalizedMatches].sort(
      (left, right) => new Date(right.scheduledAt).getTime() - new Date(left.scheduledAt).getTime()
    );
    const lastMatch = sortedByTime[0];
    let lastResult = "No completed match yet";
    if (lastMatch?.winnerRef) {
      const wonLast = lastMatch.winnerRef === playerId || playerTeamIds.has(lastMatch.winnerRef);
      lastResult = wonLast ? "Won last match" : "Lost last match";
    }

    return {
      matchesPlayed: finalizedMatches.length,
      matchesWon,
      matchesLost,
      pointsWon,
      pointsLost,
      lastResult
    };
  }, [finalizedMatches, playerId, playerTeamIds]);

  const renderMatchOutcome = (match: Match, tournamentPlayers: Player[], tournamentTeams: Team[]) => {
    const playerMap = new Map(tournamentPlayers.map((entry) => [entry.id, entry.name]));
    const teamMap = new Map(tournamentTeams.map((entry) => [entry.id, entry.name]));
    const homeLabel = match.homePlayerId
      ? playerMap.get(match.homePlayerId)
      : match.homeTeamId
        ? teamMap.get(match.homeTeamId)
        : "TBD";
    const awayLabel = match.awayPlayerId
      ? playerMap.get(match.awayPlayerId)
      : match.awayTeamId
        ? teamMap.get(match.awayTeamId)
        : "TBD";

    return `${homeLabel} ${match.homeScore ?? 0} - ${match.awayScore ?? 0} ${awayLabel}`;
  };

  if (!tournament && !error) {
    return <Typography>Loading player performance...</Typography>;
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

  return (
    <Stack spacing={3}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" useFlexGap>
        <Stack spacing={0.5}>
          <Typography variant="h4">{player?.name}</Typography>
          <Typography color="text.secondary">
            Player performance summary for {tournament?.name}
          </Typography>
        </Stack>
        <Stack direction="row" spacing={1.5}>
          {player?.isJunior ? (
            <Button component={RouterLink} to={`/tournaments/${id}/players/${playerId}/parent-zone`} variant="contained">
              Parent Zone
            </Button>
          ) : null}
          <Button component={RouterLink} to={`/tournaments/${id}/players`} variant="outlined">
            Back to Players
          </Button>
          <Button component={RouterLink} to={`/tournaments/${id}`} variant="outlined">
            Back to Tournament
          </Button>
        </Stack>
      </Stack>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 3 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="h6">Tournament Match Summary</Typography>
            <Stack spacing={1} sx={{ mt: 1.5 }}>
              <Typography>Matches Played: {summary.matchesPlayed}</Typography>
              <Typography>Matches Won: {summary.matchesWon}</Typography>
              <Typography>Matches Lost: {summary.matchesLost}</Typography>
              <Typography>{summary.lastResult}</Typography>
            </Stack>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 3 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="h6">Points</Typography>
            <Stack spacing={1} sx={{ mt: 1.5 }}>
              <Typography>Points Won: {summary.pointsWon}</Typography>
              <Typography>Points Lost: {summary.pointsLost}</Typography>
              <Typography>
                Point Difference: {summary.pointsWon - summary.pointsLost}
              </Typography>
            </Stack>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 3 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="h6">Serve & Rally</Typography>
            <Stack spacing={1} sx={{ mt: 1.5 }}>
              <Typography>Total Points Won: {playerStat?.totalPointsWon ?? 0}</Typography>
              <Typography>Serve Mistakes: {playerStat?.serveMistakes ?? 0}</Typography>
              <Typography>Tracked Shots: {playerStat?.totalTrackedShots ?? 0}</Typography>
            </Stack>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 3 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="h6">Player Info</Typography>
            <Stack spacing={1} sx={{ mt: 1.5 }}>
              <Typography>Skill: {player?.skillLevel}</Typography>
              <Typography>Phone: {player?.phone}</Typography>
              <Typography>Email: {player?.email}</Typography>
            </Stack>
          </Paper>
        </Grid>
      </Grid>
      <Paper sx={{ p: 2.5 }}>
        <Typography variant="h6">Tournament Shot Comparison</Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 1.5 }}>
          <Chip label={`Smash ${playerStat?.shotPercentages.smash ?? 0}%`} />
          <Chip label={`Drop ${playerStat?.shotPercentages.drop ?? 0}%`} />
          <Chip label={`Push ${playerStat?.shotPercentages.push ?? 0}%`} />
          <Chip label={`Clear ${playerStat?.shotPercentages.clear ?? 0}%`} />
          <Chip label={`Drive ${playerStat?.shotPercentages.drive ?? 0}%`} />
          <Chip label={`Lift ${playerStat?.shotPercentages.lift ?? 0}%`} />
          <Chip label={`Net ${playerStat?.shotPercentages.net ?? 0}%`} />
          <Chip label={`Other ${playerStat?.shotPercentages.other ?? 0}%`} />
        </Stack>
      </Paper>
      <Paper sx={{ p: 2.5 }}>
        <Typography variant="h6">Overall Stats</Typography>
        <Stack spacing={1} sx={{ mt: 1.5 }}>
          <Typography>Matches Played: {overallStats?.matchesPlayed ?? 0}</Typography>
          <Typography>Matches Won: {overallStats?.matchesWon ?? 0}</Typography>
          <Typography>Matches Lost: {overallStats?.matchesLost ?? 0}</Typography>
          <Typography>Points Won: {overallStats?.pointsWon ?? 0}</Typography>
          <Typography>Points Lost: {overallStats?.pointsLost ?? 0}</Typography>
          <Typography>Serve Mistakes: {overallStats?.serveMistakes ?? 0}</Typography>
          <Typography color="text.secondary">
            Compared by {overallStats?.comparedBy === "EMAIL" ? "player email across tournaments" : "current player record only"}
          </Typography>
        </Stack>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 1.5 }}>
          <Chip label={`Smash ${overallStats?.shotPercentages.smash ?? 0}%`} />
          <Chip label={`Drop ${overallStats?.shotPercentages.drop ?? 0}%`} />
          <Chip label={`Push ${overallStats?.shotPercentages.push ?? 0}%`} />
          <Chip label={`Clear ${overallStats?.shotPercentages.clear ?? 0}%`} />
        </Stack>
      </Paper>
      <Paper sx={{ p: 2.5 }}>
        <Typography variant="h6">Match History</Typography>
        <Stack spacing={1.25} sx={{ mt: 1.5 }}>
          {finalizedMatches.length === 0 ? (
            <Typography color="text.secondary">No completed matches recorded yet.</Typography>
          ) : (
            finalizedMatches
              .slice()
              .sort(
                (left, right) =>
                  new Date(right.scheduledAt).getTime() - new Date(left.scheduledAt).getTime()
              )
              .map((match) => (
                <Paper key={match.id} variant="outlined" sx={{ p: 1.5 }}>
                  <Typography fontWeight={700}>
                    {new Date(match.scheduledAt).toLocaleString()}
                  </Typography>
                  <Typography color="text.secondary">
                    {renderMatchOutcome(match, tournament?.players ?? [], tournament?.teams ?? [])}
                  </Typography>
                </Paper>
              ))
          )}
        </Stack>
      </Paper>
    </Stack>
  );
}
