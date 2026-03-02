import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Alert, Button, Card, CardContent, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, Typography } from "@mui/material";
import Grid from "@mui/material/Grid2";
import { useEffect, useMemo, useState } from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import { api } from "../api/client";
import { LiveScoringModal } from "../components/LiveScoringModal";
const completedStatuses = new Set(["COMPLETED", "LOCKED"]);
export function ParentZonePage() {
    const { id = "", playerId = "" } = useParams();
    const [tournament, setTournament] = useState(null);
    const [playerStats, setPlayerStats] = useState([]);
    const [overallStats, setOverallStats] = useState(null);
    const [error, setError] = useState(null);
    const [adhocOpen, setAdhocOpen] = useState(false);
    const [liveScoringMatch, setLiveScoringMatch] = useState(null);
    const [form, setForm] = useState({
        trackingMode: "SINGLES",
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
        }
        catch (reason) {
            setError(reason.message);
        }
    };
    useEffect(() => {
        void load();
    }, [id, playerId]);
    const player = useMemo(() => (tournament?.players ?? []).find((entry) => entry.id === playerId) ?? null, [playerId, tournament?.players]);
    const tournamentStat = useMemo(() => playerStats.find((entry) => entry.playerId === playerId) ?? null, [playerId, playerStats]);
    const playerMatches = useMemo(() => {
        const matches = (tournament?.matches ?? []).filter((match) => !match.isBye && (match.homePlayerId === playerId || match.awayPlayerId === playerId));
        return matches
            .slice()
            .sort((left, right) => new Date(right.scheduledAt).getTime() - new Date(left.scheduledAt).getTime());
    }, [playerId, tournament?.matches]);
    const completedMatches = useMemo(() => playerMatches.filter((match) => completedStatuses.has(match.status)), [playerMatches]);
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
            }
            else {
                pointsWon += match.awayScore ?? 0;
                pointsLost += match.homeScore ?? 0;
            }
            if (match.winnerRef) {
                if (match.winnerRef === playerId) {
                    matchesWon += 1;
                }
                else {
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
            let match;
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
            }
            else {
                const homeTeam = (tournament?.teams ?? []).find((team) => (team.players ?? []).some((entry) => entry.player.id === playerId));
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
        }
        catch (reason) {
            setError(reason.message);
        }
    };
    if (!tournament && !error) {
        return _jsx(Typography, { children: "Loading parent zone..." });
    }
    if (!player && tournament) {
        return (_jsxs(Stack, { spacing: 3, children: [_jsx(Alert, { severity: "error", children: "Player not found in this tournament." }), _jsx(Button, { component: RouterLink, to: `/tournaments/${id}/players`, variant: "outlined", children: "Back to Players" })] }));
    }
    if (player && !player.isJunior) {
        return (_jsxs(Stack, { spacing: 3, children: [_jsx(Alert, { severity: "info", children: "Parent Zone is only available for players marked as Kid / Junior Player." }), _jsxs(Stack, { direction: "row", spacing: 1.5, children: [_jsx(Button, { component: RouterLink, to: `/tournaments/${id}/players/${playerId}`, variant: "outlined", children: "Player Stats" }), _jsx(Button, { component: RouterLink, to: `/tournaments/${id}/players`, variant: "outlined", children: "Back to Players" })] })] }));
    }
    return (_jsxs(Stack, { spacing: 3, children: [_jsxs(Stack, { direction: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", useFlexGap: true, children: [_jsxs(Stack, { spacing: 0.5, children: [_jsx(Typography, { variant: "h4", children: "Parent Zone" }), _jsxs(Typography, { color: "text.secondary", children: ["Start live scoring for ", player?.name, ", save the match as you track points, and review this player's performance."] })] }), _jsxs(Stack, { direction: "row", spacing: 1.5, children: [_jsx(Button, { component: RouterLink, to: `/tournaments/${id}/players/${playerId}`, variant: "outlined", children: "Player Stats" }), _jsx(Button, { component: RouterLink, to: `/tournaments/${id}/players`, variant: "outlined", children: "Back to Players" })] })] }), error ? _jsx(Alert, { severity: "error", children: error }) : null, _jsx(Button, { variant: "contained", onClick: () => setAdhocOpen(true), children: "Start Parent Live Scoring" }), _jsxs(Grid, { container: true, spacing: 2, children: [_jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(Card, { children: _jsxs(CardContent, { children: [_jsx(Typography, { variant: "h6", children: "Tournament Stats" }), _jsxs(Stack, { spacing: 1, sx: { mt: 1.5 }, children: [_jsxs(Typography, { children: ["Matches Played: ", currentTournamentSummary.matchesPlayed] }), _jsxs(Typography, { children: ["Matches Won: ", currentTournamentSummary.matchesWon] }), _jsxs(Typography, { children: ["Matches Lost: ", currentTournamentSummary.matchesLost] }), _jsxs(Typography, { children: ["Points Won: ", currentTournamentSummary.pointsWon] }), _jsxs(Typography, { children: ["Points Lost: ", currentTournamentSummary.pointsLost] }), _jsxs(Typography, { children: ["Serve Mistakes: ", tournamentStat?.serveMistakes ?? 0] })] })] }) }) }), _jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(Card, { children: _jsxs(CardContent, { children: [_jsx(Typography, { variant: "h6", children: "Overall Stats" }), _jsxs(Stack, { spacing: 1, sx: { mt: 1.5 }, children: [_jsxs(Typography, { children: ["Matches Played: ", overallStats?.matchesPlayed ?? 0] }), _jsxs(Typography, { children: ["Matches Won: ", overallStats?.matchesWon ?? 0] }), _jsxs(Typography, { children: ["Matches Lost: ", overallStats?.matchesLost ?? 0] }), _jsxs(Typography, { children: ["Points Won: ", overallStats?.pointsWon ?? 0] }), _jsxs(Typography, { children: ["Points Lost: ", overallStats?.pointsLost ?? 0] }), _jsxs(Typography, { children: ["Compared By: ", overallStats?.comparedBy === "EMAIL" ? "Player email across tournaments" : "Current player only"] })] })] }) }) })] }), _jsx(Card, { children: _jsxs(CardContent, { children: [_jsx(Typography, { variant: "h6", children: "Shot Comparison" }), _jsxs(Typography, { color: "text.secondary", sx: { mt: 1 }, children: ["Tournament: Smash ", tournamentStat?.shotPercentages.smash ?? 0, "% \u00B7 Drop", " ", tournamentStat?.shotPercentages.drop ?? 0, "% \u00B7 Push ", tournamentStat?.shotPercentages.push ?? 0, "% \u00B7 Net", " ", tournamentStat?.shotPercentages.net ?? 0, "%"] }), _jsxs(Typography, { color: "text.secondary", sx: { mt: 1 }, children: ["Overall: Smash ", overallStats?.shotPercentages.smash ?? 0, "% \u00B7 Drop", " ", overallStats?.shotPercentages.drop ?? 0, "% \u00B7 Push ", overallStats?.shotPercentages.push ?? 0, "% \u00B7 Net", " ", overallStats?.shotPercentages.net ?? 0, "%"] })] }) }), _jsx(Card, { children: _jsxs(CardContent, { children: [_jsx(Typography, { variant: "h6", children: "Recent Matches" }), _jsx(Stack, { spacing: 1.25, sx: { mt: 1.5 }, children: playerMatches.length === 0 ? (_jsx(Typography, { color: "text.secondary", children: "No matches recorded for this player yet." })) : (playerMatches.slice(0, 6).map((match) => {
                                const opponent = match.homePlayerId === playerId
                                    ? (tournament?.players ?? []).find((entry) => entry.id === match.awayPlayerId)?.name ?? "TBD"
                                    : (tournament?.players ?? []).find((entry) => entry.id === match.homePlayerId)?.name ?? "TBD";
                                return (_jsx(Card, { variant: "outlined", children: _jsxs(CardContent, { sx: { py: 1.5 }, children: [_jsxs(Typography, { fontWeight: 700, children: ["vs ", opponent] }), _jsxs(Typography, { color: "text.secondary", children: [new Date(match.scheduledAt).toLocaleString(), " \u00B7 ", match.homeScore ?? "-", " : ", match.awayScore ?? "-", " \u00B7 ", match.status] })] }) }, match.id));
                            })) })] }) }), _jsxs(Dialog, { open: adhocOpen, onClose: () => setAdhocOpen(false), fullWidth: true, maxWidth: "sm", children: [_jsxs(DialogTitle, { children: ["Start Live Scoring For ", player?.name] }), _jsx(DialogContent, { sx: { pt: 2 }, children: _jsxs(Stack, { spacing: 2, children: [_jsxs(TextField, { select: true, fullWidth: true, label: "Tracking Format", value: form.trackingMode, onChange: (event) => setForm((current) => ({
                                        ...current,
                                        trackingMode: event.target.value
                                    })), children: [_jsx(MenuItem, { value: "SINGLES", children: "Singles" }), _jsx(MenuItem, { value: "DOUBLES", children: "Doubles" })] }), _jsx(TextField, { fullWidth: true, label: form.trackingMode === "SINGLES" ? "Opponent Name" : "Opponent Team Name", value: form.opponentName, onChange: (event) => setForm((current) => ({ ...current, opponentName: event.target.value })) }), _jsx(TextField, { fullWidth: true, type: "number", label: "Court Number", value: form.courtNumber, onChange: (event) => setForm((current) => ({ ...current, courtNumber: event.target.value })) }), _jsx(TextField, { fullWidth: true, type: "datetime-local", label: "Played At", InputLabelProps: { shrink: true }, value: form.playedAt, onChange: (event) => setForm((current) => ({ ...current, playedAt: event.target.value })) }), _jsx(Alert, { severity: "info", children: "Live scoring saves each rally immediately. Enter a manual opponent name and the app will create a temporary opponent record for this tracked match." })] }) }), _jsxs(DialogActions, { children: [_jsx(Button, { onClick: () => setAdhocOpen(false), children: "Cancel" }), _jsx(Button, { variant: "contained", onClick: () => void startParentScoring(), disabled: !form.opponentName.trim(), children: "Start Live Scoring" })] })] }), _jsx(LiveScoringModal, { open: Boolean(liveScoringMatch), match: liveScoringMatch, tournament: tournament, onClose: () => setLiveScoringMatch(null), onUpdated: load })] }));
}
