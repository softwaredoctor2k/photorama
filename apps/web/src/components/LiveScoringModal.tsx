import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography
} from "@mui/material";
import Grid from "@mui/material/Grid2";
import { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import { CourtZone, LiveRallyEvent, Match, RallyShotType, Tournament } from "../types";

type Props = {
  open: boolean;
  match: Match | null;
  tournament: Tournament | null;
  onClose: () => void;
  onUpdated: () => Promise<void>;
};

type PlayerOption = {
  id: string;
  name: string;
  side: "HOME" | "AWAY";
};

const courtZones: CourtZone[] = [
  "BACK_LEFT",
  "BACK_CENTER",
  "BACK_RIGHT",
  "MID_LEFT",
  "MID_CENTER",
  "MID_RIGHT",
  "FRONT_LEFT",
  "FRONT_CENTER",
  "FRONT_RIGHT"
];

const shotTypes: RallyShotType[] = ["SMASH", "DROP", "NET", "CLEAR", "DRIVE", "LIFT", "PUSH", "OTHER"];

const labelZone = (zone: CourtZone) => zone.replaceAll("_", " ");

const zoneGridPositions: Record<CourtZone, { column: number; row: number }> = {
  BACK_LEFT: { column: 1, row: 1 },
  BACK_CENTER: { column: 2, row: 1 },
  BACK_RIGHT: { column: 3, row: 1 },
  MID_LEFT: { column: 1, row: 2 },
  MID_CENTER: { column: 2, row: 2 },
  MID_RIGHT: { column: 3, row: 2 },
  FRONT_LEFT: { column: 1, row: 3 },
  FRONT_CENTER: { column: 2, row: 3 },
  FRONT_RIGHT: { column: 3, row: 3 }
};

const parseEventMetadata = (note?: string | null) => {
  const raw = note ?? "";
  const serverMatch = raw.match(/\[SERVER:([^\]]+)\]/);
  const receiverMatch = raw.match(/\[RECEIVER:([^\]]+)\]/);
  const isServeFault = raw.includes("[SERVE_FAULT]");
  const displayNote = raw
    .replace(/\[SERVER:[^\]]+\]/g, "")
    .replace(/\[RECEIVER:[^\]]+\]/g, "")
    .replace(/\[SERVE_FAULT\]/g, "")
    .trim();

  return {
    serverPlayerId: serverMatch?.[1] ?? "",
    receiverPlayerId: receiverMatch?.[1] ?? "",
    isServeFault,
    displayNote
  };
};

export function LiveScoringModal({ open, match, tournament, onClose, onUpdated }: Props) {
  const [events, setEvents] = useState<LiveRallyEvent[]>([]);
  const [homeScore, setHomeScore] = useState(0);
  const [awayScore, setAwayScore] = useState(0);
  const [currentServerId, setCurrentServerId] = useState("");
  const [currentReceiverId, setCurrentReceiverId] = useState("");
  const [scoringSide, setScoringSide] = useState<"HOME" | "AWAY">("HOME");
  const [scoringPlayerId, setScoringPlayerId] = useState("");
  const [faultSide, setFaultSide] = useState<"" | "HOME" | "AWAY">("");
  const [faultPlayerId, setFaultPlayerId] = useState("");
  const [serveFault, setServeFault] = useState(false);
  const [shotType, setShotType] = useState<RallyShotType>("SMASH");
  const [courtZone, setCourtZone] = useState<CourtZone>("MID_CENTER");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const playerOptions = useMemo(() => {
    if (!match || !tournament) {
      return [] as PlayerOption[];
    }

    const players = tournament.players ?? [];
    const teams = tournament.teams ?? [];
    const options: PlayerOption[] = [];

    if (match.homePlayerId) {
      const player = players.find((entry) => entry.id === match.homePlayerId);
      if (player) {
        options.push({ id: player.id, name: player.name, side: "HOME" });
      }
    }
    if (match.awayPlayerId) {
      const player = players.find((entry) => entry.id === match.awayPlayerId);
      if (player) {
        options.push({ id: player.id, name: player.name, side: "AWAY" });
      }
    }

    const homeTeam = teams.find((entry) => entry.id === match.homeTeamId);
    const awayTeam = teams.find((entry) => entry.id === match.awayTeamId);
    for (const slot of homeTeam?.players ?? []) {
      options.push({ id: slot.player.id, name: slot.player.name, side: "HOME" });
    }
    for (const slot of awayTeam?.players ?? []) {
      options.push({ id: slot.player.id, name: slot.player.name, side: "AWAY" });
    }

    return options;
  }, [match, tournament]);

  const filteredScoringPlayers = playerOptions.filter((player) => player.side === scoringSide);
  const filteredFaultPlayers = faultSide ? playerOptions.filter((player) => player.side === faultSide) : [];
  const playerById = new Map(playerOptions.map((player) => [player.id, player]));

  const sidePlayers = (side: "HOME" | "AWAY") => playerOptions.filter((player) => player.side === side);

  const otherPlayerOnSide = (playerId: string, side: "HOME" | "AWAY") => {
    const options = sidePlayers(side);
    return options.find((player) => player.id !== playerId)?.id ?? options[0]?.id ?? "";
  };

  const computeNextServeState = ({
    serverId,
    receiverId,
    scoringSide: winningSide
  }: {
    serverId: string;
    receiverId: string;
    scoringSide: "HOME" | "AWAY";
  }) => {
    const server = playerById.get(serverId);
    const receiver = playerById.get(receiverId);

    if (!server || !receiver) {
      return {
        nextServerId: "",
        nextReceiverId: ""
      };
    }

    if (winningSide === server.side) {
      return {
        nextServerId: server.id,
        nextReceiverId:
          sidePlayers(receiver.side).length > 1 ? otherPlayerOnSide(receiver.id, receiver.side) : receiver.id
      };
    }

    return {
      nextServerId: receiver.id,
      nextReceiverId: server.id
    };
  };

  const scoreTimeline = useMemo(() => {
    let runningHome = 0;
    let runningAway = 0;

    return events.map((event) => {
      if (event.scoringSide === "HOME") {
        runningHome += 1;
      } else {
        runningAway += 1;
      }

      return {
        event,
        scoreCall: `${runningHome}-${runningAway}`
      };
    });
  }, [events]);

  const load = async () => {
    if (!match) {
      return;
    }

    try {
      const result = await api.getLiveScore(match.id);
      setEvents(result.events);
      setHomeScore(result.liveScore.homeScore);
      setAwayScore(result.liveScore.awayScore);
      if (result.events.length > 0) {
        const lastEvent = result.events[result.events.length - 1];
        const metadata = parseEventMetadata(lastEvent.note);
        if (metadata.serverPlayerId && metadata.receiverPlayerId) {
          const nextServeState = computeNextServeState({
            serverId: metadata.serverPlayerId,
            receiverId: metadata.receiverPlayerId,
            scoringSide: lastEvent.scoringSide
          });
          setCurrentServerId(nextServeState.nextServerId);
          setCurrentReceiverId(nextServeState.nextReceiverId);
        }
      } else {
        setCurrentServerId(playerOptions.find((player) => player.side === "HOME")?.id ?? "");
        setCurrentReceiverId(playerOptions.find((player) => player.side === "AWAY")?.id ?? "");
      }
      setError(null);
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  useEffect(() => {
    if (!open || !match) {
      return;
    }
    void load();
  }, [match, open, tournament]);

  const serverSide = playerById.get(currentServerId)?.side;
  const receiverCandidates = serverSide
    ? playerOptions.filter((player) => player.side !== serverSide)
    : playerOptions;

  const submitRally = async () => {
    if (!match) {
      return;
    }

    try {
      const result = await api.addLiveScoreEvent(match.id, {
        scoringSide,
        serverPlayerId: currentServerId || undefined,
        receiverPlayerId: currentReceiverId || undefined,
        scoringPlayerId: scoringPlayerId || undefined,
        faultSide: faultSide || undefined,
        faultPlayerId: faultPlayerId || undefined,
        serveFault,
        shotType,
        courtZone,
        note: note.trim() || undefined
      });
      setHomeScore(result.liveScore.homeScore);
      setAwayScore(result.liveScore.awayScore);
      setScoringPlayerId("");
      setFaultSide("");
      setFaultPlayerId("");
      setServeFault(false);
      setShotType("SMASH");
      setCourtZone("MID_CENTER");
      setNote("");
      if (currentServerId && currentReceiverId) {
        const nextServeState = computeNextServeState({
          serverId: currentServerId,
          receiverId: currentReceiverId,
          scoringSide
        });
        setCurrentServerId(nextServeState.nextServerId);
        setCurrentReceiverId(nextServeState.nextReceiverId);
        setScoringSide(nextServeState.nextServerId ? playerById.get(nextServeState.nextServerId)?.side ?? "HOME" : scoringSide);
      }
      await load();
      await onUpdated();
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  const sideLabel = (side: "HOME" | "AWAY") => {
    if (!match || !tournament) {
      return side;
    }
    const playerMap = new Map((tournament.players ?? []).map((player) => [player.id, player.name]));
    const teamMap = new Map((tournament.teams ?? []).map((team) => [team.id, team.name]));

    if (side === "HOME") {
      return match.homePlayerId
        ? (playerMap.get(match.homePlayerId) ?? "Home")
        : (teamMap.get(match.homeTeamId ?? "") ?? "Home");
    }
    return match.awayPlayerId
      ? (playerMap.get(match.awayPlayerId) ?? "Away")
      : (teamMap.get(match.awayTeamId ?? "") ?? "Away");
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>Live Scoring</DialogTitle>
      <DialogContent sx={{ pt: 2 }}>
        <Stack spacing={3}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6">Live Match Score</Typography>
            <Typography sx={{ mt: 1 }}>
              {sideLabel("HOME")} {homeScore} - {awayScore} {sideLabel("AWAY")}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Score Call: {homeScore}-{awayScore}
            </Typography>
          </Paper>

          {error ? <Alert severity="error">{error}</Alert> : null}

          <Paper sx={{ p: 2 }}>
            <Typography variant="h6">Record Next Point</Typography>
            <Grid container spacing={2} sx={{ mt: 0.5 }}>
              <Grid size={{ xs: 12, md: 3 }}>
                <TextField
                  select
                  fullWidth
                  label="Current Server"
                  value={currentServerId}
                  onChange={(event) => {
                    const nextServerId = event.target.value;
                    const nextServerSide = playerById.get(nextServerId)?.side;
                    setCurrentServerId(nextServerId);
                    setScoringSide(nextServerSide ?? "HOME");
                    setScoringPlayerId("");
                    const defaultReceiver = playerOptions.find(
                      (player) => player.side !== nextServerSide
                    )?.id;
                    if (defaultReceiver) {
                      setCurrentReceiverId(defaultReceiver);
                    }
                  }}
                >
                  {playerOptions.map((player) => (
                    <MenuItem key={player.id} value={player.id}>
                      {player.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, md: 3 }}>
                <TextField
                  select
                  fullWidth
                  label="Current Receiver"
                  value={currentReceiverId}
                  onChange={(event) => setCurrentReceiverId(event.target.value)}
                >
                  {receiverCandidates.map((player) => (
                    <MenuItem key={player.id} value={player.id}>
                      {player.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, md: 3 }}>
                <TextField
                  select
                  fullWidth
                  label="Point Won By"
                  value={scoringSide}
                  onChange={(event) => {
                    setScoringSide(event.target.value as "HOME" | "AWAY");
                    setScoringPlayerId("");
                  }}
                >
                  <MenuItem value="HOME">{sideLabel("HOME")}</MenuItem>
                  <MenuItem value="AWAY">{sideLabel("AWAY")}</MenuItem>
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, md: 3 }}>
                <TextField
                  select
                  fullWidth
                  label="Winning Player"
                  value={scoringPlayerId}
                  onChange={(event) => setScoringPlayerId(event.target.value)}
                >
                  <MenuItem value="">Not specified</MenuItem>
                  {filteredScoringPlayers.map((player) => (
                    <MenuItem key={player.id} value={player.id}>
                      {player.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, md: 3 }}>
                <TextField
                  select
                  fullWidth
                  label="Shot / Outcome"
                  value={shotType}
                  onChange={(event) => setShotType(event.target.value as RallyShotType)}
                >
                  {shotTypes.map((item) => (
                    <MenuItem key={item} value={item}>
                      {item}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, md: 3 }}>
                <TextField
                  select
                  fullWidth
                  label="Fault Side"
                  value={faultSide}
                  onChange={(event) => {
                    const nextSide = event.target.value as "" | "HOME" | "AWAY";
                    setFaultSide(nextSide);
                    setFaultPlayerId("");
                  }}
                >
                  <MenuItem value="">None</MenuItem>
                  <MenuItem value="HOME">{sideLabel("HOME")}</MenuItem>
                  <MenuItem value="AWAY">{sideLabel("AWAY")}</MenuItem>
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  select
                  fullWidth
                  label="Fault Player"
                  value={faultPlayerId}
                  onChange={(event) => setFaultPlayerId(event.target.value)}
                >
                  <MenuItem value="">Not specified</MenuItem>
                  {filteredFaultPlayers.map((player) => (
                    <MenuItem key={player.id} value={player.id}>
                      {player.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, md: 8 }}>
                <TextField
                  fullWidth
                  label="Note"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Example: steep cross smash forced a weak net reply"
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={serveFault}
                      onChange={(event) => {
                        const checked = event.target.checked;
                        setServeFault(checked);
                        if (checked && !faultSide) {
                          setFaultSide(scoringSide === "HOME" ? "AWAY" : "HOME");
                        }
                      }}
                    />
                  }
                  label="Serve mistake"
                />
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: -0.5 }}>
                  Use this when the point ended because of a service error. Choose the player who made the serve mistake.
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.75 }}>
                  Next rally auto-fills the server and receiver using badminton service flow after each point.
                </Typography>
              </Grid>
            </Grid>

            <Typography variant="subtitle1" sx={{ mt: 2, mb: 1 }}>
              Court Map: Tap the area where the point was won
            </Typography>
            <Box
              sx={{
                position: "relative",
                border: "2px solid",
                borderColor: "primary.main",
                borderRadius: 3,
                p: { xs: 1, md: 1.5 },
                background:
                  "linear-gradient(180deg, rgba(18, 40, 55, 0.96), rgba(14, 29, 40, 0.98))",
                overflow: "hidden"
              }}
            >
              <Box
                sx={{
                  position: "relative",
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
                  gridTemplateRows: "repeat(3, 1fr)",
                  gap: 1,
                  aspectRatio: "0.55 / 1",
                  minHeight: { xs: 320, md: 420 },
                  borderRadius: 2,
                  p: 1,
                  background:
                    "linear-gradient(180deg, rgba(20, 69, 55, 0.96) 0%, rgba(15, 56, 45, 0.98) 100%)"
                }}
              >
                <Box
                  sx={{
                    position: "absolute",
                    left: "50%",
                    top: 8,
                    bottom: 8,
                    width: 2,
                    transform: "translateX(-50%)",
                    backgroundColor: "rgba(232, 238, 246, 0.22)"
                  }}
                />
                <Box
                  sx={{
                    position: "absolute",
                    left: 8,
                    right: 8,
                    top: "33.333%",
                    height: 2,
                    transform: "translateY(-1px)",
                    backgroundColor: "rgba(232, 238, 246, 0.18)"
                  }}
                />
                <Box
                  sx={{
                    position: "absolute",
                    left: 8,
                    right: 8,
                    top: "66.666%",
                    height: 2,
                    transform: "translateY(-1px)",
                    backgroundColor: "rgba(232, 238, 246, 0.18)"
                  }}
                />
                <Box
                  sx={{
                    position: "absolute",
                    left: 8,
                    right: 8,
                    top: "50%",
                    height: 3,
                    transform: "translateY(-1px)",
                    backgroundColor: "primary.main",
                    boxShadow: "0 0 12px rgba(41, 240, 192, 0.35)"
                  }}
                />
                <Typography
                  variant="caption"
                  sx={{
                    position: "absolute",
                    top: 14,
                    left: 16,
                    color: "text.secondary",
                    letterSpacing: "0.08em"
                  }}
                >
                  BACK COURT
                </Typography>
                <Typography
                  variant="caption"
                  sx={{
                    position: "absolute",
                    top: "calc(50% - 12px)",
                    right: 16,
                    color: "text.secondary",
                    letterSpacing: "0.08em"
                  }}
                >
                  NET
                </Typography>
                <Typography
                  variant="caption"
                  sx={{
                    position: "absolute",
                    bottom: 14,
                    left: 16,
                    color: "text.secondary",
                    letterSpacing: "0.08em"
                  }}
                >
                  FRONT COURT
                </Typography>
                {courtZones.map((zone) => (
                  <Box
                    key={zone}
                    sx={{
                      gridColumn: zoneGridPositions[zone].column,
                      gridRow: zoneGridPositions[zone].row
                    }}
                  >
                    <Button
                      fullWidth
                      variant="text"
                      onClick={() => setCourtZone(zone)}
                      sx={{
                        height: "100%",
                        minHeight: { xs: 78, md: 104 },
                        borderRadius: 2,
                        border: "1px solid",
                        borderColor:
                          courtZone === zone ? "primary.main" : "rgba(232, 238, 246, 0.14)",
                        backgroundColor:
                          courtZone === zone ? "rgba(41, 240, 192, 0.18)" : "rgba(255, 255, 255, 0.03)",
                        color: courtZone === zone ? "text.primary" : "text.secondary",
                        fontWeight: courtZone === zone ? 700 : 500,
                        transition: "all 120ms ease",
                        "&:hover": {
                          backgroundColor:
                            courtZone === zone
                              ? "rgba(41, 240, 192, 0.22)"
                              : "rgba(255, 255, 255, 0.06)"
                        }
                      }}
                    >
                      {labelZone(zone)}
                    </Button>
                  </Box>
                ))}
              </Box>
            </Box>

            <Stack direction="row" justifyContent="flex-end" sx={{ mt: 2 }}>
              <Button variant="contained" onClick={submitRally}>
                Add Rally Point
              </Button>
            </Stack>
          </Paper>

          <Paper sx={{ p: 2 }}>
            <Typography variant="h6">Rally Timeline</Typography>
            <Stack spacing={1} sx={{ mt: 1, maxHeight: 300, overflowY: "auto" }}>
              {events.length === 0 ? (
                <Typography color="text.secondary">No rally points recorded yet.</Typography>
              ) : (
                scoreTimeline.map(({ event, scoreCall }) => {
                  const metadata = parseEventMetadata(event.note);
                  return (
                  <div key={event.id}>
                    <Typography fontWeight={700}>
                      Rally {event.sequenceNumber}: {event.scoringPlayer?.name ?? sideLabel(event.scoringSide)} won
                      the point ({scoreCall})
                    </Typography>
                    <Typography color="text.secondary">
                      {metadata.serverPlayerId || metadata.receiverPlayerId
                        ? `Serve: ${playerById.get(metadata.serverPlayerId)?.name ?? "Unknown"} to ${
                            playerById.get(metadata.receiverPlayerId)?.name ?? "Unknown"
                          } · `
                        : ""}
                      Shot: {event.shotType} · Zone: {labelZone(event.courtZone)}
                      {metadata.isServeFault ? " · Serve Mistake" : ""}
                      {event.faultPlayer
                        ? ` · Fault: ${event.faultPlayer.name}`
                        : event.faultSide
                          ? ` · Fault Side: ${sideLabel(event.faultSide)}`
                          : ""}
                    </Typography>
                    {metadata.displayNote ? (
                      <Typography color="text.secondary">
                        Note: {metadata.displayNote}
                      </Typography>
                    ) : null}
                    <Divider sx={{ mt: 1 }} />
                  </div>
                );
                })
              )}
            </Stack>
          </Paper>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
