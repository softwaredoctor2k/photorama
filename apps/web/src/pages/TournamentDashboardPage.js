import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Alert, Button, Checkbox, FormControlLabel, MenuItem, Paper, Stack, Tab, Tabs, TextField, Typography } from "@mui/material";
import Grid from "@mui/material/Grid2";
import { useEffect, useState } from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import { api } from "../api/client";
export function TournamentDashboardPage() {
    const { id = "" } = useParams();
    const [dashboardView, setDashboardView] = useState("stats");
    const [tournament, setTournament] = useState(null);
    const [editForm, setEditForm] = useState({
        name: "",
        managerName: "",
        location: "",
        startDate: "",
        endDate: "",
        format: "ROUND_ROBIN_SINGLES",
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
    const [message, setMessage] = useState(null);
    const [error, setError] = useState(null);
    const [fixturesMode, setFixturesMode] = useState("AUTO");
    const [manualFixtures, setManualFixtures] = useState([]);
    const [planningResult, setPlanningResult] = useState(null);
    const normalizeAdminNote = (value) => value === "Default demo PIN is 1234" ? "" : (value ?? "");
    const toLocalDateTimeInput = (value) => {
        const date = new Date(value);
        const pad = (part) => `${part}`.padStart(2, "0");
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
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
        }
        catch (reason) {
            setError(reason.message);
        }
    };
    useEffect(() => {
        void load();
    }, [id]);
    useEffect(() => {
        const shouldPreview = tournament?.format === "ROUND_ROBIN_DOUBLES" &&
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
                    manualFixtures: fixturesMode === "AUTO"
                        ? []
                        : manualFixtures.map((fixture) => fixture.action === "REMOVE"
                            ? {
                                action: "REMOVE",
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
                            })
                });
                if (!cancelled) {
                    setPlanningResult(result);
                }
            }
            catch {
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
                manualFixtures: fixturesMode === "AUTO"
                    ? []
                    : manualFixtures.map((fixture) => fixture.action === "REMOVE"
                        ? {
                            action: "REMOVE",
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
                        })
            });
            setPlanningResult(result);
            if (result.validationErrors.length === 0 && result.schedulingConflicts.length === 0) {
                setMessage(`Generated ${result.leagueFixtures.length} league fixtures in ${result.fixturesSource} mode.`);
            }
            else {
                setMessage(null);
            }
            setError(null);
            await load();
        }
        catch (reason) {
            setError(reason.message);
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
    const updateManualFixture = (index, next) => {
        setManualFixtures((current) => current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...next } : item)));
    };
    const saveTournament = async () => {
        try {
            const updated = await api.updateTournament(id, {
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
            });
            setTournament((current) => (current ? { ...current, ...updated } : updated));
            setMessage("Tournament settings updated.");
            setError(null);
            await load();
        }
        catch (reason) {
            setError(reason.message);
        }
    };
    if (!tournament) {
        return _jsx(Typography, { children: "Loading tournament..." });
    }
    return (_jsxs(Stack, { spacing: 3, children: [error ? _jsx(Alert, { severity: "error", children: error }) : null, message ? _jsx(Alert, { severity: "success", children: message }) : null, _jsx(Paper, { sx: { p: 2.5 }, children: _jsxs(Stack, { spacing: 2.5, children: [_jsx(Stack, { direction: "column", spacing: 2, children: _jsxs(Stack, { spacing: 0.5, children: [_jsx(Typography, { variant: "h5", children: tournament.name }), tournament.managerName ? (_jsxs(Typography, { color: "text.secondary", children: ["Managed by ", tournament.managerName] })) : null, _jsx(Typography, { color: "text.secondary", children: "Use this page for player control, live scoring, and future match planning. Open setup only when needed." })] }) }), _jsxs(Tabs, { value: dashboardView, onChange: (_, value) => setDashboardView(value), variant: "fullWidth", children: [_jsx(Tab, { value: "stats", label: "Match Day Control" }), _jsx(Tab, { value: "fixtures", label: "League & Fixtures" }), _jsx(Tab, { value: "manage", label: "Tournament Setup" })] }), dashboardView === "stats" ? (_jsxs(Stack, { spacing: 2, children: [_jsxs(Stack, { spacing: 1, children: [_jsx(Typography, { variant: "h6", children: "Tournament Live Summary" }), _jsxs(Typography, { color: "text.secondary", children: [tournament.location, " \u00B7 ", tournament.format.replaceAll("_", " ")] }), _jsxs(Typography, { color: "text.secondary", children: [tournament.players?.length ?? 0, " players", tournament.format === "ROUND_ROBIN_DOUBLES"
                                                    ? ` · ${tournament.teams?.length ?? 0} teams`
                                                    : "", " · ", tournament.matches?.length ?? 0, " matches", " · ", tournament.matchDuration, " minutes / match"] })] }), _jsx(Typography, { variant: "h6", children: "Match Day Control" }), _jsx(Typography, { color: "text.secondary", children: "Use these during the event: manage players, run live scoring, control future matches, and review results." }), _jsxs(Stack, { direction: { xs: "column", sm: "row" }, spacing: 1.5, flexWrap: "wrap", useFlexGap: true, alignItems: { xs: "stretch", sm: "center" }, children: [_jsx(Button, { component: RouterLink, to: `/tournaments/${id}/players`, variant: "contained", children: "Manage Players" }), _jsx(Button, { component: RouterLink, to: `/tournaments/${id}/fixtures`, variant: "contained", children: "Live Scoring" }), _jsx(Button, { component: RouterLink, to: `/tournaments/${id}/fixtures`, variant: "outlined", children: "Future Matches" }), tournament.format === "ROUND_ROBIN_DOUBLES" ? (_jsx(Button, { component: RouterLink, to: `/tournaments/${id}/teams`, variant: "outlined", children: "Manage Teams" })) : null, _jsx(Button, { component: RouterLink, to: `/tournaments/${id}/standings`, variant: "outlined", children: "Player / Team Stats" }), _jsx(Button, { component: RouterLink, to: `/tournaments/${id}/shareables`, variant: "outlined", children: "Shareables" })] })] })) : null, dashboardView === "fixtures" ? (_jsxs(Stack, { spacing: 2, children: [_jsxs(Stack, { spacing: 1, children: [_jsx(Typography, { variant: "h6", children: "League & Fixture Summary" }), _jsxs(Typography, { color: "text.secondary", children: [tournament.location, " \u00B7 ", tournament.format.replaceAll("_", " ")] }), _jsxs(Typography, { color: "text.secondary", children: [tournament.matches?.length ?? 0, " matches", " · ", tournament.matchDuration, " minutes / match", " · ", tournament.courtCount, " courts"] })] }), _jsxs(Stack, { direction: { xs: "column", sm: "row" }, spacing: 1.5, flexWrap: "wrap", useFlexGap: true, children: [_jsx(Button, { component: RouterLink, to: `/tournaments/${id}/fixtures`, variant: "contained", children: "Open Fixtures" }), tournament.format === "ROUND_ROBIN_DOUBLES" ? (_jsx(Button, { component: RouterLink, to: `/tournaments/${id}/teams`, variant: "outlined", children: "Manage Teams" })) : null, tournament.format !== "ROUND_ROBIN_DOUBLES" ? (_jsx(Button, { variant: "outlined", onClick: generate, children: "Generate Fixtures" })) : null] }), tournament.format === "ROUND_ROBIN_DOUBLES" ? (_jsxs(_Fragment, { children: [_jsx(Alert, { severity: "info", children: "Register players first, then create fixed pairs under Teams. AUTO generates the league schedule. MANUAL uses only the fixtures you enter. HYBRID starts with AUTO fixtures, then applies your manual overrides." }), _jsxs(Grid, { container: true, spacing: 2, children: [_jsx(Grid, { size: { xs: 12, md: 4 }, children: _jsxs(TextField, { select: true, fullWidth: true, label: "Fixtures Mode", value: fixturesMode, onChange: (event) => setFixturesMode(event.target.value), children: [_jsx(MenuItem, { value: "AUTO", children: "AUTO" }), _jsx(MenuItem, { value: "MANUAL", children: "MANUAL" }), _jsx(MenuItem, { value: "HYBRID", children: "HYBRID" })] }) }), _jsx(Grid, { size: { xs: 12, md: 8 }, children: _jsxs(Stack, { direction: "row", spacing: 2, justifyContent: "flex-end", children: [fixturesMode !== "AUTO" ? (_jsx(Button, { variant: "outlined", onClick: addManualFixtureRow, children: "Add Manual Fixture" })) : null, _jsx(Button, { variant: "contained", onClick: generate, children: "Generate Fixtures" })] }) })] }), fixturesMode !== "AUTO"
                                            ? manualFixtures.map((fixture, index) => (_jsx(Paper, { sx: { p: 2 }, children: _jsxs(Grid, { container: true, spacing: 2, children: [_jsx(Grid, { size: { xs: 12, md: 2 }, children: _jsx(TextField, { fullWidth: true, label: "Fixture Id", value: fixture.id, onChange: (event) => updateManualFixture(index, { id: event.target.value }) }) }), _jsx(Grid, { size: { xs: 12, md: 2 }, children: _jsxs(TextField, { select: true, fullWidth: true, label: "Action", value: fixture.action, onChange: (event) => updateManualFixture(index, {
                                                                    action: event.target.value
                                                                }), children: [_jsx(MenuItem, { value: "SCHEDULE", children: "SCHEDULE" }), _jsx(MenuItem, { value: "REMOVE", children: "REMOVE" })] }) }), _jsx(Grid, { size: { xs: 12, md: 2 }, children: _jsxs(TextField, { select: true, fullWidth: true, label: "Stage", value: fixture.stage, onChange: (event) => updateManualFixture(index, {
                                                                    stage: event.target.value
                                                                }), children: [_jsx(MenuItem, { value: "LEAGUE", children: "LEAGUE" }), _jsx(MenuItem, { value: "SEMI", children: "SEMI" }), _jsx(MenuItem, { value: "FINAL", children: "FINAL" }), _jsx(MenuItem, { value: "THIRD_PLACE", children: "THIRD PLACE" })] }) }), _jsx(Grid, { size: { xs: 12, md: 3 }, children: _jsx(TextField, { select: true, fullWidth: true, label: "Home Team", value: fixture.homeTeamId, onChange: (event) => updateManualFixture(index, { homeTeamId: event.target.value }), children: (tournament.teams ?? []).map((team) => (_jsx(MenuItem, { value: team.id, children: team.name }, team.id))) }) }), _jsx(Grid, { size: { xs: 12, md: 3 }, children: _jsx(TextField, { select: true, fullWidth: true, label: "Away Team", value: fixture.awayTeamId, onChange: (event) => updateManualFixture(index, { awayTeamId: event.target.value }), children: (tournament.teams ?? []).map((team) => (_jsx(MenuItem, { value: team.id, children: team.name }, team.id))) }) }), fixture.action === "SCHEDULE" ? (_jsxs(_Fragment, { children: [_jsx(Grid, { size: { xs: 12, md: 2 }, children: _jsx(TextField, { fullWidth: true, type: "number", label: "Preferred Day", value: fixture.preferredDay, onChange: (event) => updateManualFixture(index, { preferredDay: event.target.value }) }) }), _jsx(Grid, { size: { xs: 12, md: 2 }, children: _jsx(TextField, { fullWidth: true, type: "number", label: "Preferred Slot", value: fixture.preferredSlot, onChange: (event) => updateManualFixture(index, { preferredSlot: event.target.value }) }) }), _jsx(Grid, { size: { xs: 12, md: 3 }, children: _jsx(FormControlLabel, { control: _jsx(Checkbox, { checked: fixture.locked, onChange: (event) => updateManualFixture(index, { locked: event.target.checked }) }), label: "Lock To Day / Slot" }) })] })) : null, _jsx(Grid, { size: { xs: 12, md: 2 }, children: _jsx(Button, { color: "error", onClick: () => setManualFixtures((current) => current.filter((_, itemIndex) => itemIndex !== index)), children: "Remove Row" }) })] }) }, fixture.id)))
                                            : null, manualFixtures.length > 0 ? (_jsxs(Paper, { sx: { p: 2 }, children: [_jsx(Typography, { variant: "h6", children: "Pending Manual Fixtures" }), _jsx(Stack, { spacing: 0.5, sx: { mt: 1 }, children: manualFixtures.map((fixture) => (_jsx(Typography, { color: "text.secondary", children: fixture.action === "REMOVE"
                                                            ? `REMOVE ${fixture.stage}: ${fixture.homeTeamId || "?"} vs ${fixture.awayTeamId || "?"}`
                                                            : `${fixture.id}: ${fixture.stage} · ${fixture.homeTeamId || "?"} vs ${fixture.awayTeamId || "?"}${fixture.locked ? " (locked)" : ""}` }, fixture.id))) })] })) : null, planningResult?.validationErrors.length ? (_jsx(Alert, { severity: "error", children: planningResult.validationErrors.join(" ") })) : null, planningResult?.schedulingConflicts.length ? (_jsx(Alert, { severity: "warning", children: planningResult.schedulingConflicts.join(" ") })) : null, planningResult?.dailySchedule.length ? (_jsxs(Paper, { sx: { p: 2 }, children: [_jsx(Typography, { variant: "h6", children: "Daily Plan" }), _jsx(Stack, { spacing: 1, sx: { mt: 1 }, children: planningResult.dailySchedule.map((day) => (_jsxs("div", { children: [_jsxs(Typography, { fontWeight: 700, children: ["Day ", day.dayIndex + 1, " \u00B7 ", day.date] }), day.matches.map((match) => (_jsxs(Typography, { color: "text.secondary", children: [match.stage, " \u00B7 Court ", match.courtNumber, " \u00B7", " ", new Date(match.scheduledAt).toLocaleString()] }, match.id)))] }, `${day.dayIndex}-${day.date}`))) })] })) : null] })) : null] })) : null, dashboardView === "manage" ? (_jsxs(Stack, { spacing: 2, children: [_jsx(Typography, { variant: "h5", children: "Edit Tournament" }), tournament.format !== editForm.format ? (_jsx(Alert, { severity: "info", children: "Save Tournament to apply the format change across teams, fixtures, and standings." })) : null, _jsxs(Grid, { container: true, spacing: 2, children: [_jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(TextField, { fullWidth: true, label: "Tournament Name", value: editForm.name, onChange: (event) => setEditForm((current) => ({ ...current, name: event.target.value })) }) }), _jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(TextField, { fullWidth: true, label: "Tournament Manager Name", value: editForm.managerName, onChange: (event) => setEditForm((current) => ({ ...current, managerName: event.target.value })), helperText: "Name of the organizer responsible for this tournament." }) }), _jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(TextField, { fullWidth: true, label: "Location", value: editForm.location, onChange: (event) => setEditForm((current) => ({ ...current, location: event.target.value })) }) }), _jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(TextField, { fullWidth: true, type: "datetime-local", label: "Start", InputLabelProps: { shrink: true }, value: editForm.startDate, onChange: (event) => setEditForm((current) => ({ ...current, startDate: event.target.value })) }) }), _jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(TextField, { fullWidth: true, type: "datetime-local", label: "End", InputLabelProps: { shrink: true }, value: editForm.endDate, onChange: (event) => setEditForm((current) => ({ ...current, endDate: event.target.value })) }) }), _jsx(Grid, { size: { xs: 12, md: 4 }, children: _jsxs(TextField, { select: true, fullWidth: true, label: "Format", value: editForm.format, onChange: (event) => setEditForm((current) => ({
                                                    ...current,
                                                    format: event.target.value
                                                })), children: [_jsx(MenuItem, { value: "ROUND_ROBIN_SINGLES", children: "Round Robin Singles" }), _jsx(MenuItem, { value: "ROUND_ROBIN_DOUBLES", children: "Round Robin Doubles" }), _jsx(MenuItem, { value: "KNOCKOUT_SINGLES", children: "Knockout Singles" })] }) }), _jsx(Grid, { size: { xs: 6, md: 2 }, children: _jsx(TextField, { fullWidth: true, type: "number", label: "Points", value: editForm.pointsPerGame, onChange: (event) => setEditForm((current) => ({ ...current, pointsPerGame: event.target.value })) }) }), _jsx(Grid, { size: { xs: 6, md: 2 }, children: _jsx(TextField, { fullWidth: true, type: "number", label: "Best Of", value: editForm.bestOf, onChange: (event) => setEditForm((current) => ({ ...current, bestOf: event.target.value })) }) }), _jsx(Grid, { size: { xs: 6, md: 2 }, children: _jsx(TextField, { fullWidth: true, type: "number", label: "Courts", value: editForm.courtCount, onChange: (event) => setEditForm((current) => ({ ...current, courtCount: event.target.value })) }) }), _jsx(Grid, { size: { xs: 6, md: 2 }, children: _jsx(TextField, { fullWidth: true, type: "number", label: "Match Duration", value: editForm.matchDuration, onChange: (event) => setEditForm((current) => ({ ...current, matchDuration: event.target.value })) }) }), _jsx(Grid, { size: { xs: 6, md: 3 }, children: _jsx(TextField, { fullWidth: true, type: "number", label: "Session Minutes", value: editForm.sessionMinutes, onChange: (event) => setEditForm((current) => ({ ...current, sessionMinutes: event.target.value })) }) }), _jsx(Grid, { size: { xs: 6, md: 3 }, children: _jsx(TextField, { fullWidth: true, label: "Days (CSV)", value: editForm.daysOfWeek, onChange: (event) => setEditForm((current) => ({ ...current, daysOfWeek: event.target.value })) }) }), _jsx(Grid, { size: { xs: 6, md: 3 }, children: _jsx(TextField, { fullWidth: true, type: "time", label: "Window Start", InputLabelProps: { shrink: true }, value: editForm.startTime, onChange: (event) => setEditForm((current) => ({ ...current, startTime: event.target.value })) }) }), _jsx(Grid, { size: { xs: 6, md: 3 }, children: _jsx(TextField, { fullWidth: true, type: "time", label: "Window End", InputLabelProps: { shrink: true }, value: editForm.endTime, onChange: (event) => setEditForm((current) => ({ ...current, endTime: event.target.value })) }) }), _jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(TextField, { fullWidth: true, label: "Fixture Order Key", helperText: "Same key gives the same match order. Change it to create a different order.", value: editForm.randomSeed, onChange: (event) => setEditForm((current) => ({ ...current, randomSeed: event.target.value })) }) }), _jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(TextField, { fullWidth: true, label: "Admin Note", value: editForm.adminPinHint, onChange: (event) => setEditForm((current) => ({ ...current, adminPinHint: event.target.value })) }) })] }), _jsx(Button, { variant: "contained", onClick: saveTournament, disabled: editForm.name.trim().length < 2, children: "Save Tournament" })] })) : null] }) })] }));
}
