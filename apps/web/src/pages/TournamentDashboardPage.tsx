import {
  Alert,
  Button,
  Checkbox,
  FormControlLabel,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography
} from "@mui/material";
import SettingsIcon from "@mui/icons-material/Settings";
import EventNoteIcon from "@mui/icons-material/EventNote";
import SportsScoreIcon from "@mui/icons-material/SportsScore";
import Grid from "@mui/material/Grid2";
import { useEffect, useState } from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import { api } from "../api/client";
import { FixturePlanningResult, Tournament } from "../types";

type PlannerRow = {
  id: string;
  action: "SCHEDULE" | "REMOVE";
  stage: "LEAGUE" | "SEMI" | "FINAL" | "THIRD_PLACE";
  homeTeamId: string;
  awayTeamId: string;
  preferredDay: string;
  preferredSlot: string;
  locked: boolean;
};

export function TournamentDashboardPage() {
  const { id = "" } = useParams();
  const [dashboardView, setDashboardView] = useState<"manage" | "fixtures" | "stats">("stats");
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    managerName: "",
    location: "",
    startDate: "",
    endDate: "",
    format: "ROUND_ROBIN_SINGLES" as Tournament["format"],
    pointsPerGame: "21",
    bestOf: "3",
    courtCount: "2",
    matchDuration: "20",
    sessionMinutes: "60",
    daysOfWeek: "SAT",
    startTime: "09:00",
    endTime: "10:00",
    randomSeed: "seed-1",
    adminPinHint: ""
  });
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fixturesMode, setFixturesMode] = useState<"AUTO" | "MANUAL" | "HYBRID">("AUTO");
  const [manualFixtures, setManualFixtures] = useState<PlannerRow[]>([]);
  const [planningResult, setPlanningResult] = useState<FixturePlanningResult | null>(null);

  const normalizeAdminNote = (value?: string | null) =>
    value === "Default demo PIN is 1234" ? "" : (value ?? "");

  const toLocalDateTimeInput = (value: string) => {
    const date = new Date(value);
    const pad = (part: number) => `${part}`.padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
      date.getHours()
    )}:${pad(date.getMinutes())}`;
  };

  const load = async () => {
    try {
      const nextTournament = await api.getTournament(id);
      setTournament(nextTournament);
      setEditForm({
        name: nextTournament.name,
        managerName: nextTournament.managerName ?? "",
        location: nextTournament.location,
        startDate: toLocalDateTimeInput(nextTournament.startDate),
        endDate: toLocalDateTimeInput(nextTournament.endDate),
        format: nextTournament.format,
        pointsPerGame: `${nextTournament.scoringRules?.pointsPerGame ?? 21}`,
        bestOf: `${nextTournament.scoringRules?.bestOf ?? 3}`,
        courtCount: `${nextTournament.courtCount}`,
        matchDuration: `${nextTournament.matchDuration}`,
        sessionMinutes: `${nextTournament.sessionMinutes}`,
        daysOfWeek: nextTournament.daysOfWeek.join(","),
        startTime: nextTournament.startTime,
        endTime: nextTournament.endTime,
        randomSeed: nextTournament.randomSeed,
        adminPinHint: normalizeAdminNote(nextTournament.adminPinHint)
      });
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  useEffect(() => {
    const shouldPreview =
      tournament?.format === "ROUND_ROBIN_DOUBLES" &&
      (fixturesMode !== "AUTO" || manualFixtures.length > 0);

    if (!shouldPreview) {
      if (fixturesMode === "AUTO") {
        setPlanningResult(null);
      }
      return;
    }

    let cancelled = false;

    const runPreview = async () => {
      try {
        const result = await api.planFixtures(id, {
          fixturesMode,
          manualFixtures:
            fixturesMode === "AUTO"
              ? []
              : manualFixtures.map((fixture) =>
                  fixture.action === "REMOVE"
                    ? {
                        action: "REMOVE" as const,
                        matchKey: {
                          stage: fixture.stage,
                          homeTeamId: fixture.homeTeamId,
                          awayTeamId: fixture.awayTeamId
                        }
                      }
                    : {
                        id: fixture.id,
                        stage: fixture.stage,
                        homeTeamId: fixture.homeTeamId,
                        awayTeamId: fixture.awayTeamId,
                        preferredDay:
                          fixture.preferredDay === "" ? undefined : Number(fixture.preferredDay),
                        preferredSlot:
                          fixture.preferredSlot === "" ? undefined : Number(fixture.preferredSlot),
                        locked: fixture.locked
                      }
                )
        });

        if (!cancelled) {
          setPlanningResult(result);
        }
      } catch {
        if (!cancelled) {
          setPlanningResult(null);
        }
      }
    };

    void runPreview();

    return () => {
      cancelled = true;
    };
  }, [fixturesMode, id, manualFixtures, tournament?.format]);

  const generate = async () => {
    try {
      const result = await api.generateFixtures(id, {
        fixturesMode,
        manualFixtures:
          fixturesMode === "AUTO"
            ? []
            : manualFixtures.map((fixture) =>
                fixture.action === "REMOVE"
                  ? {
                      action: "REMOVE" as const,
                      matchKey: {
                        stage: fixture.stage,
                        homeTeamId: fixture.homeTeamId,
                        awayTeamId: fixture.awayTeamId
                      }
                    }
                  : {
                      id: fixture.id,
                      stage: fixture.stage,
                      homeTeamId: fixture.homeTeamId,
                      awayTeamId: fixture.awayTeamId,
                      preferredDay: fixture.preferredDay === "" ? undefined : Number(fixture.preferredDay),
                      preferredSlot: fixture.preferredSlot === "" ? undefined : Number(fixture.preferredSlot),
                      locked: fixture.locked
                    }
              )
      });
      setPlanningResult(result);
      if (result.validationErrors.length === 0 && result.schedulingConflicts.length === 0) {
        setMessage(`Generated ${result.leagueFixtures.length} league fixtures in ${result.fixturesSource} mode.`);
      } else {
        setMessage(null);
      }
      setError(null);
      await load();
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  const addManualFixtureRow = () => {
    setManualFixtures((current) => [
      ...current,
      {
        id: `manual-${current.length + 1}`,
        action: "SCHEDULE",
        stage: "LEAGUE",
        homeTeamId: "",
        awayTeamId: "",
        preferredDay: "",
        preferredSlot: "",
        locked: false
      }
    ]);
  };

  const updateManualFixture = (index: number, next: Partial<PlannerRow>) => {
    setManualFixtures((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...next } : item))
    );
  };

  const saveTournament = async () => {
    try {
      const updated = await api.updateTournament(
        id,
        {
        name: editForm.name,
        managerName: editForm.managerName || undefined,
        location: editForm.location,
          startDate: new Date(editForm.startDate).toISOString(),
          endDate: new Date(editForm.endDate).toISOString(),
          format: editForm.format,
          scoringRules: {
            pointsPerGame: Number(editForm.pointsPerGame),
            bestOf: Number(editForm.bestOf)
          },
          courtCount: Number(editForm.courtCount),
          matchDuration: Number(editForm.matchDuration),
          sessionMinutes: Number(editForm.sessionMinutes),
          daysOfWeek: editForm.daysOfWeek
            .split(",")
            .map((value) => value.trim().toUpperCase())
            .filter(Boolean),
          startTime: editForm.startTime,
          endTime: editForm.endTime,
          randomSeed: editForm.randomSeed,
          adminPinHint: editForm.adminPinHint || undefined
        }
      );
      setTournament((current) => (current ? { ...current, ...updated } : updated));
      setMessage("Tournament settings updated.");
      setError(null);
      await load();
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  if (!tournament) {
    return <Typography>Loading tournament...</Typography>;
  }

  return (
    <Stack spacing={3}>
      {error ? <Alert severity="error">{error}</Alert> : null}
      {message ? <Alert severity="success">{message}</Alert> : null}
      <Paper sx={{ p: 2.5 }}>
        <Stack spacing={2.5}>
          <Stack
            direction="column"
            spacing={2}
          >
            <Stack spacing={0.5}>
              <Typography variant="h5">{tournament.name}</Typography>
              {tournament.managerName ? (
                <Typography color="text.secondary">Managed by {tournament.managerName}</Typography>
              ) : null}
              <Typography color="text.secondary">
                Use this page for player control, live scoring, and future match planning. Open setup only when needed.
              </Typography>
            </Stack>
          </Stack>
          <Tabs
            value={dashboardView}
            onChange={(_, value) => setDashboardView(value as "stats" | "fixtures" | "manage")}
            variant="fullWidth"
          >
            <Tab value="stats" label="Match Day Control" />
            <Tab value="fixtures" label="League & Fixtures" />
            <Tab value="manage" label="Tournament Setup" />
          </Tabs>
          {dashboardView === "stats" ? (
            <Stack spacing={2}>
              <Stack spacing={1}>
                <Typography variant="h6">Tournament Live Summary</Typography>
                <Typography color="text.secondary">
                  {tournament.location} · {tournament.format.replaceAll("_", " ")}
                </Typography>
                <Typography color="text.secondary">
                  {tournament.players?.length ?? 0} players
                  {tournament.format === "ROUND_ROBIN_DOUBLES"
                    ? ` · ${tournament.teams?.length ?? 0} teams`
                    : ""}
                  {" · "}
                  {tournament.matches?.length ?? 0} matches
                  {" · "}
                  {tournament.matchDuration} minutes / match
                </Typography>
              </Stack>
              <Typography variant="h6">Match Day Control</Typography>
              <Typography color="text.secondary">
                Use these during the event: manage players, run live scoring, control future matches, and review results.
              </Typography>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={1.5}
                flexWrap="wrap"
                useFlexGap
                alignItems={{ xs: "stretch", sm: "center" }}
              >
                <Button component={RouterLink} to={`/tournaments/${id}/players`} variant="contained">
                  Manage Players
                </Button>
                <Button component={RouterLink} to={`/tournaments/${id}/fixtures`} variant="contained">
                  Live Scoring
                </Button>
                <Button component={RouterLink} to={`/tournaments/${id}/fixtures`} variant="outlined">
                  Future Matches
                </Button>
                {tournament.format === "ROUND_ROBIN_DOUBLES" ? (
                  <Button component={RouterLink} to={`/tournaments/${id}/teams`} variant="outlined">
                    Manage Teams
                  </Button>
                ) : null}
                <Button component={RouterLink} to={`/tournaments/${id}/standings`} variant="outlined">
                  Player / Team Stats
                </Button>
                <Button component={RouterLink} to={`/tournaments/${id}/shareables`} variant="outlined">
                  Shareables
                </Button>
              </Stack>
            </Stack>
          ) : null}
          {dashboardView === "fixtures" ? (
            <Stack spacing={2}>
              <Stack spacing={1}>
                <Typography variant="h6">League & Fixture Summary</Typography>
                <Typography color="text.secondary">
                  {tournament.location} · {tournament.format.replaceAll("_", " ")}
                </Typography>
                <Typography color="text.secondary">
                  {tournament.matches?.length ?? 0} matches
                  {" · "}
                  {tournament.matchDuration} minutes / match
                  {" · "}
                  {tournament.courtCount} courts
                </Typography>
              </Stack>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={1.5}
                flexWrap="wrap"
                useFlexGap
              >
                <Button component={RouterLink} to={`/tournaments/${id}/fixtures`} variant="contained">
                  Open Fixtures
                </Button>
                {tournament.format === "ROUND_ROBIN_DOUBLES" ? (
                  <Button component={RouterLink} to={`/tournaments/${id}/teams`} variant="outlined">
                    Manage Teams
                  </Button>
                ) : null}
                {tournament.format !== "ROUND_ROBIN_DOUBLES" ? (
                  <Button variant="outlined" onClick={generate}>
                    Generate Fixtures
                  </Button>
                ) : null}
              </Stack>
              {tournament.format === "ROUND_ROBIN_DOUBLES" ? (
                <>
                  <Alert severity="info">
                    Register players first, then create fixed pairs under Teams. AUTO generates the league schedule.
                    MANUAL uses only the fixtures you enter. HYBRID starts with AUTO fixtures, then applies your manual
                    overrides.
                  </Alert>
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, md: 4 }}>
                      <TextField
                        select
                        fullWidth
                        label="Fixtures Mode"
                        value={fixturesMode}
                        onChange={(event) =>
                          setFixturesMode(event.target.value as "AUTO" | "MANUAL" | "HYBRID")
                        }
                      >
                        <MenuItem value="AUTO">AUTO</MenuItem>
                        <MenuItem value="MANUAL">MANUAL</MenuItem>
                        <MenuItem value="HYBRID">HYBRID</MenuItem>
                      </TextField>
                    </Grid>
                    <Grid size={{ xs: 12, md: 8 }}>
                      <Stack direction="row" spacing={2} justifyContent="flex-end">
                        {fixturesMode !== "AUTO" ? (
                          <Button variant="outlined" onClick={addManualFixtureRow}>
                            Add Manual Fixture
                          </Button>
                        ) : null}
                        <Button variant="contained" onClick={generate}>
                          Generate Fixtures
                        </Button>
                      </Stack>
                    </Grid>
                  </Grid>
                  {fixturesMode !== "AUTO"
                    ? manualFixtures.map((fixture, index) => (
                        <Paper key={fixture.id} sx={{ p: 2 }}>
                          <Grid container spacing={2}>
                            <Grid size={{ xs: 12, md: 2 }}>
                              <TextField
                                fullWidth
                                label="Fixture Id"
                                value={fixture.id}
                                onChange={(event) =>
                                  updateManualFixture(index, { id: event.target.value })
                                }
                              />
                            </Grid>
                            <Grid size={{ xs: 12, md: 2 }}>
                              <TextField
                                select
                                fullWidth
                                label="Action"
                                value={fixture.action}
                                onChange={(event) =>
                                  updateManualFixture(index, {
                                    action: event.target.value as "SCHEDULE" | "REMOVE"
                                  })
                                }
                              >
                                <MenuItem value="SCHEDULE">SCHEDULE</MenuItem>
                                <MenuItem value="REMOVE">REMOVE</MenuItem>
                              </TextField>
                            </Grid>
                            <Grid size={{ xs: 12, md: 2 }}>
                              <TextField
                                select
                                fullWidth
                                label="Stage"
                                value={fixture.stage}
                                onChange={(event) =>
                                  updateManualFixture(index, {
                                    stage: event.target.value as PlannerRow["stage"]
                                  })
                                }
                              >
                                <MenuItem value="LEAGUE">LEAGUE</MenuItem>
                                <MenuItem value="SEMI">SEMI</MenuItem>
                                <MenuItem value="FINAL">FINAL</MenuItem>
                                <MenuItem value="THIRD_PLACE">THIRD PLACE</MenuItem>
                              </TextField>
                            </Grid>
                            <Grid size={{ xs: 12, md: 3 }}>
                              <TextField
                                select
                                fullWidth
                                label="Home Team"
                                value={fixture.homeTeamId}
                                onChange={(event) =>
                                  updateManualFixture(index, { homeTeamId: event.target.value })
                                }
                              >
                                {(tournament.teams ?? []).map((team) => (
                                  <MenuItem key={team.id} value={team.id}>
                                    {team.name}
                                  </MenuItem>
                                ))}
                              </TextField>
                            </Grid>
                            <Grid size={{ xs: 12, md: 3 }}>
                              <TextField
                                select
                                fullWidth
                                label="Away Team"
                                value={fixture.awayTeamId}
                                onChange={(event) =>
                                  updateManualFixture(index, { awayTeamId: event.target.value })
                                }
                              >
                                {(tournament.teams ?? []).map((team) => (
                                  <MenuItem key={team.id} value={team.id}>
                                    {team.name}
                                  </MenuItem>
                                ))}
                              </TextField>
                            </Grid>
                            {fixture.action === "SCHEDULE" ? (
                              <>
                                <Grid size={{ xs: 12, md: 2 }}>
                                  <TextField
                                    fullWidth
                                    type="number"
                                    label="Preferred Day"
                                    value={fixture.preferredDay}
                                    onChange={(event) =>
                                      updateManualFixture(index, { preferredDay: event.target.value })
                                    }
                                  />
                                </Grid>
                                <Grid size={{ xs: 12, md: 2 }}>
                                  <TextField
                                    fullWidth
                                    type="number"
                                    label="Preferred Slot"
                                    value={fixture.preferredSlot}
                                    onChange={(event) =>
                                      updateManualFixture(index, { preferredSlot: event.target.value })
                                    }
                                  />
                                </Grid>
                                <Grid size={{ xs: 12, md: 3 }}>
                                  <FormControlLabel
                                    control={
                                      <Checkbox
                                        checked={fixture.locked}
                                        onChange={(event) =>
                                          updateManualFixture(index, { locked: event.target.checked })
                                        }
                                      />
                                    }
                                    label="Lock To Day / Slot"
                                  />
                                </Grid>
                              </>
                            ) : null}
                            <Grid size={{ xs: 12, md: 2 }}>
                              <Button
                                color="error"
                                onClick={() =>
                                  setManualFixtures((current) =>
                                    current.filter((_, itemIndex) => itemIndex !== index)
                                  )
                                }
                              >
                                Remove Row
                              </Button>
                            </Grid>
                          </Grid>
                        </Paper>
                      ))
                    : null}
                  {manualFixtures.length > 0 ? (
                    <Paper sx={{ p: 2 }}>
                      <Typography variant="h6">Pending Manual Fixtures</Typography>
                      <Stack spacing={0.5} sx={{ mt: 1 }}>
                        {manualFixtures.map((fixture) => (
                          <Typography key={fixture.id} color="text.secondary">
                            {fixture.action === "REMOVE"
                              ? `REMOVE ${fixture.stage}: ${fixture.homeTeamId || "?"} vs ${fixture.awayTeamId || "?"}`
                              : `${fixture.id}: ${fixture.stage} · ${fixture.homeTeamId || "?"} vs ${
                                  fixture.awayTeamId || "?"
                                }${fixture.locked ? " (locked)" : ""}`}
                          </Typography>
                        ))}
                      </Stack>
                    </Paper>
                  ) : null}
                  {planningResult?.validationErrors.length ? (
                    <Alert severity="error">{planningResult.validationErrors.join(" ")}</Alert>
                  ) : null}
                  {planningResult?.schedulingConflicts.length ? (
                    <Alert severity="warning">{planningResult.schedulingConflicts.join(" ")}</Alert>
                  ) : null}
                  {planningResult?.dailySchedule.length ? (
                    <Paper sx={{ p: 2 }}>
                      <Typography variant="h6">Daily Plan</Typography>
                      <Stack spacing={1} sx={{ mt: 1 }}>
                        {planningResult.dailySchedule.map((day) => (
                          <div key={`${day.dayIndex}-${day.date}`}>
                            <Typography fontWeight={700}>
                              Day {day.dayIndex + 1} · {day.date}
                            </Typography>
                            {day.matches.map((match) => (
                              <Typography key={match.id} color="text.secondary">
                                {match.stage} · Court {match.courtNumber} ·{" "}
                                {new Date(match.scheduledAt).toLocaleString()}
                              </Typography>
                            ))}
                          </div>
                        ))}
                      </Stack>
                    </Paper>
                  ) : null}
                </>
              ) : null}
            </Stack>
          ) : null}
          {dashboardView === "manage" ? (
            <Stack spacing={2}>
              <Typography variant="h5">Edit Tournament</Typography>
              {tournament.format !== editForm.format ? (
                <Alert severity="info">
                  Save Tournament to apply the format change across teams, fixtures, and standings.
                </Alert>
              ) : null}
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    label="Tournament Name"
                    value={editForm.name}
                    onChange={(event) =>
                      setEditForm((current) => ({ ...current, name: event.target.value }))
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    label="Tournament Manager Name"
                    value={editForm.managerName}
                    onChange={(event) =>
                      setEditForm((current) => ({ ...current, managerName: event.target.value }))
                    }
                    helperText="Name of the organizer responsible for this tournament."
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    label="Location"
                    value={editForm.location}
                    onChange={(event) =>
                      setEditForm((current) => ({ ...current, location: event.target.value }))
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    type="datetime-local"
                    label="Start"
                    InputLabelProps={{ shrink: true }}
                    value={editForm.startDate}
                    onChange={(event) =>
                      setEditForm((current) => ({ ...current, startDate: event.target.value }))
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    type="datetime-local"
                    label="End"
                    InputLabelProps={{ shrink: true }}
                    value={editForm.endDate}
                    onChange={(event) =>
                      setEditForm((current) => ({ ...current, endDate: event.target.value }))
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField
                    select
                    fullWidth
                    label="Format"
                    value={editForm.format}
                    onChange={(event) =>
                      setEditForm((current) => ({
                        ...current,
                        format: event.target.value as Tournament["format"]
                      }))
                    }
                  >
                    <MenuItem value="ROUND_ROBIN_SINGLES">Round Robin Singles</MenuItem>
                    <MenuItem value="ROUND_ROBIN_DOUBLES">Round Robin Doubles</MenuItem>
                    <MenuItem value="KNOCKOUT_SINGLES">Knockout Singles</MenuItem>
                  </TextField>
                </Grid>
                <Grid size={{ xs: 6, md: 2 }}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Points"
                    value={editForm.pointsPerGame}
                    onChange={(event) =>
                      setEditForm((current) => ({ ...current, pointsPerGame: event.target.value }))
                    }
                  />
                </Grid>
                <Grid size={{ xs: 6, md: 2 }}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Best Of"
                    value={editForm.bestOf}
                    onChange={(event) =>
                      setEditForm((current) => ({ ...current, bestOf: event.target.value }))
                    }
                  />
                </Grid>
                <Grid size={{ xs: 6, md: 2 }}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Courts"
                    value={editForm.courtCount}
                    onChange={(event) =>
                      setEditForm((current) => ({ ...current, courtCount: event.target.value }))
                    }
                  />
                </Grid>
                <Grid size={{ xs: 6, md: 2 }}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Match Duration"
                    value={editForm.matchDuration}
                    onChange={(event) =>
                      setEditForm((current) => ({ ...current, matchDuration: event.target.value }))
                    }
                  />
                </Grid>
                <Grid size={{ xs: 6, md: 3 }}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Session Minutes"
                    value={editForm.sessionMinutes}
                    onChange={(event) =>
                      setEditForm((current) => ({ ...current, sessionMinutes: event.target.value }))
                    }
                  />
                </Grid>
                <Grid size={{ xs: 6, md: 3 }}>
                  <TextField
                    fullWidth
                    label="Days (CSV)"
                    value={editForm.daysOfWeek}
                    onChange={(event) =>
                      setEditForm((current) => ({ ...current, daysOfWeek: event.target.value }))
                    }
                  />
                </Grid>
                <Grid size={{ xs: 6, md: 3 }}>
                  <TextField
                    fullWidth
                    type="time"
                    label="Window Start"
                    InputLabelProps={{ shrink: true }}
                    value={editForm.startTime}
                    onChange={(event) =>
                      setEditForm((current) => ({ ...current, startTime: event.target.value }))
                    }
                  />
                </Grid>
                <Grid size={{ xs: 6, md: 3 }}>
                  <TextField
                    fullWidth
                    type="time"
                    label="Window End"
                    InputLabelProps={{ shrink: true }}
                    value={editForm.endTime}
                    onChange={(event) =>
                      setEditForm((current) => ({ ...current, endTime: event.target.value }))
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    label="Fixture Order Key"
                    helperText="Same key gives the same match order. Change it to create a different order."
                    value={editForm.randomSeed}
                    onChange={(event) =>
                      setEditForm((current) => ({ ...current, randomSeed: event.target.value }))
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    label="Admin Note"
                    value={editForm.adminPinHint}
                    onChange={(event) =>
                      setEditForm((current) => ({ ...current, adminPinHint: event.target.value }))
                    }
                  />
                </Grid>
              </Grid>
              <Button
                variant="contained"
                onClick={saveTournament}
                disabled={editForm.name.trim().length < 2}
              >
                Save Tournament
              </Button>
            </Stack>
          ) : null}
        </Stack>
      </Paper>
    </Stack>
  );
}
