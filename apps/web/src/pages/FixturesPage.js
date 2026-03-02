import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Alert, Box, Button, Chip, Card, CardContent, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import { api } from "../api/client";
import { LiveScoringModal } from "../components/LiveScoringModal";
import { ScoreEntryModal } from "../components/ScoreEntryModal";
const participantLabel = (match, players, teams) => {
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
    const [tournament, setTournament] = useState(null);
    const [selectedMatch, setSelectedMatch] = useState(null);
    const [scoreOverrideLock, setScoreOverrideLock] = useState(false);
    const [liveScoringMatch, setLiveScoringMatch] = useState(null);
    const [rescheduleMatch, setRescheduleMatch] = useState(null);
    const [adhocOpen, setAdhocOpen] = useState(false);
    const [adhocForm, setAdhocForm] = useState({
        stage: "LEAGUE",
        homeId: "",
        awayId: "",
        courtNumber: "1",
        playedAt: new Date().toISOString().slice(0, 16)
    });
    const [rescheduleAt, setRescheduleAt] = useState("");
    const [error, setError] = useState(null);
    const load = async () => {
        try {
            setTournament(await api.getTournament(id));
        }
        catch (reason) {
            setError(reason.message);
        }
    };
    useEffect(() => {
        void load();
    }, [id]);
    const matches = useMemo(() => tournament?.matches ?? [], [tournament]);
    const hasMatchStarted = (match) => new Date(match.scheduledAt).getTime() <= Date.now();
    const upcomingMatches = useMemo(() => matches.filter((match) => !match.isBye && !hasMatchStarted(match)), [matches]);
    const pastAndLiveMatches = useMemo(() => matches.filter((match) => !match.isBye && hasMatchStarted(match)), [matches]);
    const byeMatches = useMemo(() => matches.filter((match) => match.isBye), [matches]);
    const openScoreModal = (match, forceOverrideLock = false) => {
        setSelectedMatch(match);
        setScoreOverrideLock(forceOverrideLock || match.status === "LOCKED");
    };
    const handleSaveScore = async (payload) => {
        if (!selectedMatch) {
            return;
        }
        try {
            await api.saveScore(selectedMatch.id, payload);
            setSelectedMatch(null);
            await load();
        }
        catch (reason) {
            setError(reason.message);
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
            const payload = tournament.format === "ROUND_ROBIN_DOUBLES"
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
        }
        catch (reason) {
            setError(reason.message);
        }
    };
    const selectionOptions = tournament?.format === "ROUND_ROBIN_DOUBLES"
        ? (tournament?.teams ?? []).map((team) => ({ id: team.id, label: team.name }))
        : (tournament?.players ?? []).map((player) => ({ id: player.id, label: player.name }));
    const toLocalDateTimeInput = (value) => {
        const date = new Date(value);
        const pad = (part) => `${part}`.padStart(2, "0");
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
    };
    const openRescheduleDialog = (match) => {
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
        }
        catch (reason) {
            setError(reason.message);
        }
    };
    const goLiveNow = async (match) => {
        try {
            const updated = await api.rescheduleMatch(match.id, new Date().toISOString());
            setLiveScoringMatch(updated);
            await load();
        }
        catch (reason) {
            setError(reason.message);
        }
    };
    const renderMatchCards = (sectionMatches, section) => (_jsx(Box, { sx: {
            display: "grid",
            gridTemplateColumns: { xs: "1fr", lg: "repeat(2, minmax(0, 1fr))" },
            gap: 2
        }, children: sectionMatches.map((match) => (_jsx(Card, { variant: "outlined", children: _jsx(CardContent, { sx: { p: { xs: 2, md: 2.5 } }, children: _jsxs(Stack, { spacing: 2, children: [_jsxs(Stack, { direction: "row", justifyContent: "space-between", alignItems: "flex-start", spacing: 1, children: [_jsxs(Stack, { spacing: 0.25, children: [_jsx(Typography, { variant: "caption", color: "text.secondary", children: new Date(match.scheduledAt).toLocaleString() }), _jsxs(Typography, { variant: "caption", color: "text.secondary", children: ["Court ", match.courtNumber] })] }), _jsxs(Typography, { variant: "subtitle1", sx: { fontWeight: 700 }, children: ["Round ", match.roundNumber] }), _jsx(Chip, { label: section === "upcoming" ? "SCHEDULED" : match.status, size: "small", sx: { ml: "auto" } })] }), _jsx(Typography, { sx: { fontWeight: 700, lineHeight: 1.35 }, children: participantLabel(match, tournament?.players, tournament?.teams) }), _jsx(Box, { sx: {
                                px: 1.5,
                                py: 1.25,
                                borderRadius: 2,
                                border: "1px solid",
                                borderColor: "divider",
                                backgroundColor: "rgba(255,255,255,0.02)"
                            }, children: _jsxs(Stack, { direction: "row", justifyContent: "space-between", alignItems: "center", children: [_jsx(Typography, { variant: "caption", color: "text.secondary", children: "Current Score" }), _jsxs(Typography, { sx: { fontWeight: 800, letterSpacing: "0.04em" }, children: [match.homeScore ?? "-", " : ", match.awayScore ?? "-"] })] }) }), section === "upcoming" && !match.isBye ? (_jsx(Alert, { severity: "info", sx: { py: 0 }, children: "This match stays scheduled until its time arrives or you click Go Live Now." })) : null, _jsxs(Stack, { spacing: 1, children: [_jsxs(Stack, { direction: "row", spacing: 1, flexWrap: "wrap", useFlexGap: true, children: [_jsx(Button, { size: "small", variant: "text", onClick: () => openRescheduleDialog(match), children: section === "upcoming" ? "Schedule Match" : "Adjust Time" }), section === "upcoming" && !match.isBye ? (_jsx(Button, { size: "small", variant: "text", color: "secondary", onClick: () => void goLiveNow(match), children: "Go Live Now" })) : null] }), _jsxs(Stack, { direction: { xs: "column", sm: "row" }, spacing: 1, children: [match.status === "LOCKED" ? (_jsx(Button, { fullWidth: true, size: "small", variant: "outlined", disabled: match.isBye || section === "upcoming", onClick: () => openScoreModal(match, true), children: "Unlock & Edit Score" })) : (_jsx(Button, { fullWidth: true, size: "small", variant: "outlined", disabled: match.isBye || section === "upcoming", onClick: () => openScoreModal(match), children: "Enter Score" })), _jsx(Button, { fullWidth: true, size: "small", variant: "contained", disabled: match.isBye || section === "upcoming", onClick: () => setLiveScoringMatch(match), children: "Live Scoring" })] })] })] }) }) }, match.id))) }));
    return (_jsxs(Stack, { spacing: 3, children: [_jsxs(Stack, { direction: "row", justifyContent: "space-between", alignItems: "center", children: [_jsx(Typography, { variant: "h4", children: "Fixtures" }), _jsxs(Stack, { direction: "row", spacing: 1, children: [_jsx(Button, { variant: "contained", onClick: openAdhocDialog, children: "Add Ad Hoc Match" }), _jsx(Button, { component: RouterLink, to: `/tournaments/${id}`, variant: "outlined", children: "Back to Tournament" })] })] }), error ? _jsx(Alert, { severity: "error", children: error }) : null, _jsxs(Stack, { spacing: 3, children: [_jsxs(Stack, { spacing: 1.5, children: [_jsx(Typography, { variant: "h5", children: "Upcoming Matches" }), _jsx(Typography, { variant: "body2", color: "text.secondary", children: "Future matches remain scheduled. Use Go Live Now only when you are starting the match early." }), upcomingMatches.length === 0 ? (_jsx(Alert, { severity: "info", children: "No future matches are scheduled right now." })) : (renderMatchCards(upcomingMatches, "upcoming"))] }), _jsxs(Stack, { spacing: 1.5, children: [_jsx(Typography, { variant: "h5", children: "Past and Live Matches" }), pastAndLiveMatches.length === 0 ? (_jsx(Alert, { severity: "info", children: "No past or currently active matches yet." })) : (renderMatchCards(pastAndLiveMatches, "past"))] }), _jsxs(Stack, { spacing: 1.5, children: [_jsx(Typography, { variant: "h5", children: "Bye Rounds" }), byeMatches.length === 0 ? (_jsx(Alert, { severity: "info", children: "No byes in this tournament." })) : (_jsx(Box, { sx: {
                                    display: "grid",
                                    gridTemplateColumns: { xs: "1fr", lg: "repeat(2, minmax(0, 1fr))" },
                                    gap: 2
                                }, children: byeMatches.map((match) => (_jsx(Card, { variant: "outlined", children: _jsx(CardContent, { sx: { p: { xs: 2, md: 2.5 } }, children: _jsxs(Stack, { spacing: 1.25, children: [_jsxs(Stack, { direction: "row", justifyContent: "space-between", alignItems: "center", spacing: 1, children: [_jsxs(Typography, { variant: "subtitle1", sx: { fontWeight: 700 }, children: ["Round ", match.roundNumber] }), _jsx(Chip, { label: "BYE", size: "small" })] }), _jsx(Typography, { color: "text.secondary", children: new Date(match.scheduledAt).toLocaleString() }), _jsx(Typography, { sx: { fontWeight: 700 }, children: participantLabel(match, tournament?.players, tournament?.teams) }), _jsx(Typography, { variant: "body2", color: "text.secondary", children: "This is not a playable fixture. It is tracked separately so it does not block scheduling." })] }) }) }, match.id))) }))] })] }), _jsx(ScoreEntryModal, { open: Boolean(selectedMatch), match: selectedMatch, defaultOverrideLock: scoreOverrideLock, onClose: () => setSelectedMatch(null), onSave: handleSaveScore }), _jsx(LiveScoringModal, { open: Boolean(liveScoringMatch), match: liveScoringMatch, tournament: tournament, onClose: () => setLiveScoringMatch(null), onUpdated: load }), _jsxs(Dialog, { open: Boolean(rescheduleMatch), onClose: () => setRescheduleMatch(null), fullWidth: true, maxWidth: "sm", children: [_jsx(DialogTitle, { children: "Override Match Time" }), _jsx(DialogContent, { sx: { pt: 2 }, children: _jsxs(Stack, { spacing: 2, children: [_jsx(Alert, { severity: "info", children: "Use this if the real match timing changed. You can move the match to now and begin scoring immediately." }), _jsx(TextField, { fullWidth: true, type: "datetime-local", label: "Match Time", InputLabelProps: { shrink: true }, value: rescheduleAt, onChange: (event) => setRescheduleAt(event.target.value) })] }) }), _jsxs(DialogActions, { children: [_jsx(Button, { onClick: () => setRescheduleMatch(null), children: "Cancel" }), _jsx(Button, { variant: "outlined", color: "secondary", onClick: () => {
                                    setRescheduleAt(toLocalDateTimeInput(new Date().toISOString()));
                                }, children: "Set To Now" }), _jsx(Button, { variant: "contained", onClick: () => void saveReschedule(), disabled: !rescheduleAt, children: "Save Time" })] })] }), _jsxs(Dialog, { open: adhocOpen, onClose: () => setAdhocOpen(false), fullWidth: true, maxWidth: "sm", children: [_jsx(DialogTitle, { children: "Add Ad Hoc Match" }), _jsx(DialogContent, { sx: { pt: 2 }, children: _jsxs(Stack, { spacing: 2, children: [_jsx(Alert, { severity: "info", children: "Use this for a current or past match outside the planned schedule. The match will open directly in live scoring." }), _jsxs(TextField, { select: true, fullWidth: true, label: "Stage", value: adhocForm.stage, onChange: (event) => setAdhocForm((current) => ({
                                        ...current,
                                        stage: event.target.value
                                    })), children: [_jsx(MenuItem, { value: "LEAGUE", children: "League" }), _jsx(MenuItem, { value: "SEMI", children: "Semi" }), _jsx(MenuItem, { value: "FINAL", children: "Final" }), _jsx(MenuItem, { value: "THIRD_PLACE", children: "Third Place" })] }), _jsx(TextField, { select: true, fullWidth: true, label: tournament?.format === "ROUND_ROBIN_DOUBLES" ? "Home Team" : "Home Player", value: adhocForm.homeId, onChange: (event) => setAdhocForm((current) => ({
                                        ...current,
                                        homeId: event.target.value
                                    })), children: selectionOptions.map((option) => (_jsx(MenuItem, { value: option.id, children: option.label }, option.id))) }), _jsx(TextField, { select: true, fullWidth: true, label: tournament?.format === "ROUND_ROBIN_DOUBLES" ? "Away Team" : "Away Player", value: adhocForm.awayId, onChange: (event) => setAdhocForm((current) => ({
                                        ...current,
                                        awayId: event.target.value
                                    })), children: selectionOptions.map((option) => (_jsx(MenuItem, { value: option.id, disabled: option.id === adhocForm.homeId, children: option.label }, option.id))) }), _jsxs(Stack, { direction: { xs: "column", md: "row" }, spacing: 2, children: [_jsx(TextField, { fullWidth: true, type: "number", label: "Court Number", value: adhocForm.courtNumber, onChange: (event) => setAdhocForm((current) => ({
                                                ...current,
                                                courtNumber: event.target.value
                                            })) }), _jsx(TextField, { fullWidth: true, type: "datetime-local", label: "Played At", InputLabelProps: { shrink: true }, value: adhocForm.playedAt, onChange: (event) => setAdhocForm((current) => ({
                                                ...current,
                                                playedAt: event.target.value
                                            })) })] })] }) }), _jsxs(DialogActions, { children: [_jsx(Button, { onClick: () => setAdhocOpen(false), children: "Cancel" }), _jsx(Button, { variant: "contained", onClick: () => void createAdhocMatch(), disabled: !adhocForm.homeId || !adhocForm.awayId || !adhocForm.playedAt, children: "Create and Start Live Scoring" })] })] })] }));
}
