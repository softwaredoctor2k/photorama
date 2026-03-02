import {
  Alert,
  Box,
  Button,
  Chip,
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
import { ChangeEvent, useEffect, useMemo, useState } from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import { api } from "../api/client";
import { LiveScoringModal } from "../components/LiveScoringModal";
import { ScoreEntryModal } from "../components/ScoreEntryModal";
import { Match, Tournament } from "../types";

const participantLabel = (
  match: Match,
  players: Tournament["players"],
  teams: Tournament["teams"]
) => {
  const playerMap = new Map((players ?? []).map((player) => [player.id, player.name]));
  const teamMap = new Map((teams ?? []).map((team) => [team.id, team.name]));
  const home = match.homePlayerId
    ? playerMap.get(match.homePlayerId)
    : match.homeTeamId
      ? teamMap.get(match.homeTeamId)
      : "TBD";
  const away = match.awayPlayerId
    ? playerMap.get(match.awayPlayerId)
    : match.awayTeamId
      ? teamMap.get(match.awayTeamId)
      : "TBD";
  if (match.isBye) {
    return `${match.byePlayerId ? playerMap.get(match.byePlayerId) : "Bye"} has a bye`;
  }
  return `${home} vs ${away}`;
};

export function FixturesPage() {
  const { id = "" } = useParams();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [scoreOverrideLock, setScoreOverrideLock] = useState(false);
  const [liveScoringMatch, setLiveScoringMatch] = useState<Match | null>(null);
  const [rescheduleMatch, setRescheduleMatch] = useState<Match | null>(null);
  const [adhocOpen, setAdhocOpen] = useState(false);
  const [adhocForm, setAdhocForm] = useState({
    stage: "LEAGUE" as "LEAGUE" | "SEMI" | "FINAL" | "THIRD_PLACE",
    homeId: "",
    awayId: "",
    courtNumber: "1",
    playedAt: new Date().toISOString().slice(0, 16)
  });
  const [rescheduleAt, setRescheduleAt] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setTournament(await api.getTournament(id));
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  const matches = useMemo(() => tournament?.matches ?? [], [tournament]);
  const hasMatchStarted = (match: Match) => new Date(match.scheduledAt).getTime() <= Date.now();
  const upcomingMatches = useMemo(
    () => matches.filter((match) => !match.isBye && !hasMatchStarted(match)),
    [matches]
  );
  const pastAndLiveMatches = useMemo(
    () => matches.filter((match) => !match.isBye && hasMatchStarted(match)),
    [matches]
  );
  const byeMatches = useMemo(
    () => matches.filter((match) => match.isBye),
    [matches]
  );

  const openScoreModal = (match: Match, forceOverrideLock = false) => {
    setSelectedMatch(match);
    setScoreOverrideLock(forceOverrideLock || match.status === "LOCKED");
  };

  const handleSaveScore = async (payload: {
    homeScore: number;
    awayScore: number;
    confirm: boolean;
    overrideLock: boolean;
  }) => {
    if (!selectedMatch) {
      return;
    }

    try {
      await api.saveScore(selectedMatch.id, payload);
      setSelectedMatch(null);
      await load();
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  const openAdhocDialog = () => {
    setError(null);
    setAdhocForm({
      stage: "LEAGUE",
      homeId: "",
      awayId: "",
      courtNumber: "1",
      playedAt: new Date().toISOString().slice(0, 16)
    });
    setAdhocOpen(true);
  };

  const createAdhocMatch = async () => {
    if (!tournament) {
      return;
    }

    try {
      const payload =
        tournament.format === "ROUND_ROBIN_DOUBLES"
          ? {
              stage: adhocForm.stage,
              homeTeamId: adhocForm.homeId,
              awayTeamId: adhocForm.awayId,
              courtNumber: Number(adhocForm.courtNumber),
              playedAt: new Date(adhocForm.playedAt).toISOString()
            }
          : {
              stage: adhocForm.stage,
              homePlayerId: adhocForm.homeId,
              awayPlayerId: adhocForm.awayId,
              courtNumber: Number(adhocForm.courtNumber),
              playedAt: new Date(adhocForm.playedAt).toISOString()
            };

      const match = await api.addAdhocMatch(id, payload);
      setAdhocOpen(false);
      await load();
      setLiveScoringMatch(match);
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  const selectionOptions =
    tournament?.format === "ROUND_ROBIN_DOUBLES"
      ? (tournament?.teams ?? []).map((team) => ({ id: team.id, label: team.name }))
      : (tournament?.players ?? []).map((player) => ({ id: player.id, label: player.name }));

  const toLocalDateTimeInput = (value: string) => {
    const date = new Date(value);
    const pad = (part: number) => `${part}`.padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
      date.getHours()
    )}:${pad(date.getMinutes())}`;
  };

  const openRescheduleDialog = (match: Match) => {
    setError(null);
    setRescheduleMatch(match);
    setRescheduleAt(toLocalDateTimeInput(match.scheduledAt));
  };

  const saveReschedule = async () => {
    if (!rescheduleMatch || !rescheduleAt) {
      return;
    }

    try {
      await api.rescheduleMatch(rescheduleMatch.id, new Date(rescheduleAt).toISOString());
      setRescheduleMatch(null);
      setRescheduleAt("");
      await load();
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  const goLiveNow = async (match: Match) => {
    try {
      const updated = await api.rescheduleMatch(match.id, new Date().toISOString());
      setLiveScoringMatch(updated);
      await load();
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  const renderMatchCards = (sectionMatches: Match[], section: "upcoming" | "past") => (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", lg: "repeat(2, minmax(0, 1fr))" },
        gap: 2
      }}
    >
      {sectionMatches.map((match) => (
        <Card key={match.id} variant="outlined">
          <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
            <Stack spacing={2}>
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                <Stack spacing={0.25}>
                  <Typography variant="caption" color="text.secondary">
                    {new Date(match.scheduledAt).toLocaleString()}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Court {match.courtNumber}
                  </Typography>
                </Stack>
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                  Round {match.roundNumber}
                </Typography>
                <Chip
                  label={section === "upcoming" ? "SCHEDULED" : match.status}
                  size="small"
                  sx={{ ml: "auto" }}
                />
              </Stack>
              <Typography sx={{ fontWeight: 700, lineHeight: 1.35 }}>
                {participantLabel(match, tournament?.players, tournament?.teams)}
              </Typography>
              <Box
                sx={{
                  px: 1.5,
                  py: 1.25,
                  borderRadius: 2,
                  border: "1px solid",
                  borderColor: "divider",
                  backgroundColor: "rgba(255,255,255,0.02)"
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="caption" color="text.secondary">
                    Current Score
                  </Typography>
                  <Typography sx={{ fontWeight: 800, letterSpacing: "0.04em" }}>
                    {match.homeScore ?? "-"} : {match.awayScore ?? "-"}
                  </Typography>
                </Stack>
              </Box>
              {section === "upcoming" && !match.isBye ? (
                <Alert severity="info" sx={{ py: 0 }}>
                  This match stays scheduled until its time arrives or you click Go Live Now.
                </Alert>
              ) : null}
              <Stack spacing={1}>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  <Button size="small" variant="text" onClick={() => openRescheduleDialog(match)}>
                    {section === "upcoming" ? "Schedule Match" : "Adjust Time"}
                  </Button>
                  {section === "upcoming" && !match.isBye ? (
                    <Button
                      size="small"
                      variant="text"
                      color="secondary"
                      onClick={() => void goLiveNow(match)}
                    >
                      Go Live Now
                    </Button>
                  ) : null}
                </Stack>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                  {match.status === "LOCKED" ? (
                    <Button
                      fullWidth
                      size="small"
                      variant="outlined"
                      disabled={match.isBye || section === "upcoming"}
                      onClick={() => openScoreModal(match, true)}
                    >
                      Unlock & Edit Score
                    </Button>
                  ) : (
                    <Button
                      fullWidth
                      size="small"
                      variant="outlined"
                      disabled={match.isBye || section === "upcoming"}
                      onClick={() => openScoreModal(match)}
                    >
                      Enter Score
                    </Button>
                  )}
                  <Button
                    fullWidth
                    size="small"
                    variant="contained"
                    disabled={match.isBye || section === "upcoming"}
                    onClick={() => setLiveScoringMatch(match)}
                  >
                    Live Scoring
                  </Button>
                </Stack>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      ))}
    </Box>
  );

  return (
    <Stack spacing={3}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography variant="h4">Fixtures</Typography>
        <Stack direction="row" spacing={1}>
          <Button variant="contained" onClick={openAdhocDialog}>
            Add Ad Hoc Match
          </Button>
          <Button component={RouterLink} to={`/tournaments/${id}`} variant="outlined">
            Back to Tournament
          </Button>
        </Stack>
      </Stack>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Stack spacing={3}>
        <Stack spacing={1.5}>
          <Typography variant="h5">Upcoming Matches</Typography>
          <Typography variant="body2" color="text.secondary">
            Future matches remain scheduled. Use Go Live Now only when you are starting the match early.
          </Typography>
          {upcomingMatches.length === 0 ? (
            <Alert severity="info">No future matches are scheduled right now.</Alert>
          ) : (
            renderMatchCards(upcomingMatches, "upcoming")
          )}
        </Stack>
        <Stack spacing={1.5}>
          <Typography variant="h5">Past and Live Matches</Typography>
          {pastAndLiveMatches.length === 0 ? (
            <Alert severity="info">No past or currently active matches yet.</Alert>
          ) : (
            renderMatchCards(pastAndLiveMatches, "past")
          )}
        </Stack>
        <Stack spacing={1.5}>
          <Typography variant="h5">Bye Rounds</Typography>
          {byeMatches.length === 0 ? (
            <Alert severity="info">No byes in this tournament.</Alert>
          ) : (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", lg: "repeat(2, minmax(0, 1fr))" },
                gap: 2
              }}
            >
              {byeMatches.map((match) => (
                <Card key={match.id} variant="outlined">
                  <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
                    <Stack spacing={1.25}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                          Round {match.roundNumber}
                        </Typography>
                        <Chip label="BYE" size="small" />
                      </Stack>
                      <Typography color="text.secondary">
                        {new Date(match.scheduledAt).toLocaleString()}
                      </Typography>
                      <Typography sx={{ fontWeight: 700 }}>
                        {participantLabel(match, tournament?.players, tournament?.teams)}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        This is not a playable fixture. It is tracked separately so it does not block scheduling.
                      </Typography>
                    </Stack>
                  </CardContent>
                </Card>
              ))}
            </Box>
          )}
        </Stack>
      </Stack>
      <ScoreEntryModal
        open={Boolean(selectedMatch)}
        match={selectedMatch}
        defaultOverrideLock={scoreOverrideLock}
        onClose={() => setSelectedMatch(null)}
        onSave={handleSaveScore}
      />
      <LiveScoringModal
        open={Boolean(liveScoringMatch)}
        match={liveScoringMatch}
        tournament={tournament}
        onClose={() => setLiveScoringMatch(null)}
        onUpdated={load}
      />
      <Dialog open={Boolean(rescheduleMatch)} onClose={() => setRescheduleMatch(null)} fullWidth maxWidth="sm">
        <DialogTitle>Override Match Time</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Stack spacing={2}>
            <Alert severity="info">
              Use this if the real match timing changed. You can move the match to now and begin scoring immediately.
            </Alert>
            <TextField
              fullWidth
              type="datetime-local"
              label="Match Time"
              InputLabelProps={{ shrink: true }}
              value={rescheduleAt}
              onChange={(event: ChangeEvent<HTMLInputElement>) => setRescheduleAt(event.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRescheduleMatch(null)}>Cancel</Button>
          <Button
            variant="outlined"
            color="secondary"
            onClick={() => {
              setRescheduleAt(toLocalDateTimeInput(new Date().toISOString()));
            }}
          >
            Set To Now
          </Button>
          <Button variant="contained" onClick={() => void saveReschedule()} disabled={!rescheduleAt}>
            Save Time
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog open={adhocOpen} onClose={() => setAdhocOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Add Ad Hoc Match</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Stack spacing={2}>
            <Alert severity="info">
              Use this for a current or past match outside the planned schedule. The match will open directly in live scoring.
            </Alert>
            <TextField
              select
              fullWidth
              label="Stage"
              value={adhocForm.stage}
              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                setAdhocForm((current) => ({
                  ...current,
                  stage: event.target.value as "LEAGUE" | "SEMI" | "FINAL" | "THIRD_PLACE"
                }))
              }
            >
              <MenuItem value="LEAGUE">League</MenuItem>
              <MenuItem value="SEMI">Semi</MenuItem>
              <MenuItem value="FINAL">Final</MenuItem>
              <MenuItem value="THIRD_PLACE">Third Place</MenuItem>
            </TextField>
            <TextField
              select
              fullWidth
              label={tournament?.format === "ROUND_ROBIN_DOUBLES" ? "Home Team" : "Home Player"}
              value={adhocForm.homeId}
              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                setAdhocForm((current) => ({
                  ...current,
                  homeId: event.target.value
                }))
              }
            >
              {selectionOptions.map((option) => (
                <MenuItem key={option.id} value={option.id}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              fullWidth
              label={tournament?.format === "ROUND_ROBIN_DOUBLES" ? "Away Team" : "Away Player"}
              value={adhocForm.awayId}
              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                setAdhocForm((current) => ({
                  ...current,
                  awayId: event.target.value
                }))
              }
            >
              {selectionOptions.map((option) => (
                <MenuItem key={option.id} value={option.id} disabled={option.id === adhocForm.homeId}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
            <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
              <TextField
                fullWidth
                type="number"
                label="Court Number"
                value={adhocForm.courtNumber}
                onChange={(event: ChangeEvent<HTMLInputElement>) =>
                  setAdhocForm((current) => ({
                    ...current,
                    courtNumber: event.target.value
                  }))
                }
              />
              <TextField
                fullWidth
                type="datetime-local"
                label="Played At"
                InputLabelProps={{ shrink: true }}
                value={adhocForm.playedAt}
                onChange={(event: ChangeEvent<HTMLInputElement>) =>
                  setAdhocForm((current) => ({
                    ...current,
                    playedAt: event.target.value
                  }))
                }
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAdhocOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={() => void createAdhocMatch()}
            disabled={!adhocForm.homeId || !adhocForm.awayId || !adhocForm.playedAt}
          >
            Create and Start Live Scoring
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
