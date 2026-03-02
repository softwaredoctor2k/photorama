import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Alert, Button, Chip, Paper, Stack, Typography } from "@mui/material";
import Grid from "@mui/material/Grid2";
import { useEffect, useMemo, useState } from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import { api } from "../api/client";
const completedStatuses = new Set(["COMPLETED", "LOCKED"]);
export function PlayerStatsPage() {
    const { id = "", playerId = "" } = useParams();
    const [tournament, setTournament] = useState(null);
    const [playerStats, setPlayerStats] = useState([]);
    const [overallStats, setOverallStats] = useState(null);
    const [error, setError] = useState(null);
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
            }
            catch (reason) {
                setError(reason.message);
            }
        };
        void load();
    }, [id, playerId]);
    const player = useMemo(() => (tournament?.players ?? []).find((entry) => entry.id === playerId) ?? null, [playerId, tournament?.players]);
    const playerStat = useMemo(() => playerStats.find((entry) => entry.playerId === playerId) ?? null, [playerId, playerStats]);
    const playerTeamIds = useMemo(() => {
        const ids = new Set();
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
            const directSingles = match.homePlayerId === playerId || match.awayPlayerId === playerId;
            const viaTeam = (match.homeTeamId && playerTeamIds.has(match.homeTeamId)) ||
                (match.awayTeamId && playerTeamIds.has(match.awayTeamId));
            return Boolean(directSingles || viaTeam);
        });
    }, [playerId, playerTeamIds, tournament]);
    const finalizedMatches = useMemo(() => relevantMatches.filter((match) => completedStatuses.has(match.status)), [relevantMatches]);
    const summary = useMemo(() => {
        let matchesWon = 0;
        let matchesLost = 0;
        let pointsWon = 0;
        let pointsLost = 0;
        for (const match of finalizedMatches) {
            const playerOnHomeSide = match.homePlayerId === playerId || (match.homeTeamId ? playerTeamIds.has(match.homeTeamId) : false);
            const playerOnAwaySide = match.awayPlayerId === playerId || (match.awayTeamId ? playerTeamIds.has(match.awayTeamId) : false);
            if (playerOnHomeSide) {
                pointsWon += match.homeScore ?? 0;
                pointsLost += match.awayScore ?? 0;
            }
            else if (playerOnAwaySide) {
                pointsWon += match.awayScore ?? 0;
                pointsLost += match.homeScore ?? 0;
            }
            if (match.winnerRef) {
                const winnerIsPlayer = match.winnerRef === playerId || playerTeamIds.has(match.winnerRef);
                if (winnerIsPlayer) {
                    matchesWon += 1;
                }
                else {
                    matchesLost += 1;
                }
            }
        }
        const sortedByTime = [...finalizedMatches].sort((left, right) => new Date(right.scheduledAt).getTime() - new Date(left.scheduledAt).getTime());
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
    const renderMatchOutcome = (match, tournamentPlayers, tournamentTeams) => {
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
        return _jsx(Typography, { children: "Loading player performance..." });
    }
    if (!player && tournament) {
        return (_jsxs(Stack, { spacing: 3, children: [_jsx(Alert, { severity: "error", children: "Player not found in this tournament." }), _jsx(Button, { component: RouterLink, to: `/tournaments/${id}/players`, variant: "outlined", children: "Back to Players" })] }));
    }
    return (_jsxs(Stack, { spacing: 3, children: [_jsxs(Stack, { direction: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", useFlexGap: true, children: [_jsxs(Stack, { spacing: 0.5, children: [_jsx(Typography, { variant: "h4", children: player?.name }), _jsxs(Typography, { color: "text.secondary", children: ["Player performance summary for ", tournament?.name] })] }), _jsxs(Stack, { direction: "row", spacing: 1.5, children: [player?.isJunior ? (_jsx(Button, { component: RouterLink, to: `/tournaments/${id}/players/${playerId}/parent-zone`, variant: "contained", children: "Parent Zone" })) : null, _jsx(Button, { component: RouterLink, to: `/tournaments/${id}/players`, variant: "outlined", children: "Back to Players" }), _jsx(Button, { component: RouterLink, to: `/tournaments/${id}`, variant: "outlined", children: "Back to Tournament" })] })] }), error ? _jsx(Alert, { severity: "error", children: error }) : null, _jsxs(Grid, { container: true, spacing: 2, children: [_jsx(Grid, { size: { xs: 12, md: 3 }, children: _jsxs(Paper, { sx: { p: 2.5 }, children: [_jsx(Typography, { variant: "h6", children: "Tournament Match Summary" }), _jsxs(Stack, { spacing: 1, sx: { mt: 1.5 }, children: [_jsxs(Typography, { children: ["Matches Played: ", summary.matchesPlayed] }), _jsxs(Typography, { children: ["Matches Won: ", summary.matchesWon] }), _jsxs(Typography, { children: ["Matches Lost: ", summary.matchesLost] }), _jsx(Typography, { children: summary.lastResult })] })] }) }), _jsx(Grid, { size: { xs: 12, md: 3 }, children: _jsxs(Paper, { sx: { p: 2.5 }, children: [_jsx(Typography, { variant: "h6", children: "Points" }), _jsxs(Stack, { spacing: 1, sx: { mt: 1.5 }, children: [_jsxs(Typography, { children: ["Points Won: ", summary.pointsWon] }), _jsxs(Typography, { children: ["Points Lost: ", summary.pointsLost] }), _jsxs(Typography, { children: ["Point Difference: ", summary.pointsWon - summary.pointsLost] })] })] }) }), _jsx(Grid, { size: { xs: 12, md: 3 }, children: _jsxs(Paper, { sx: { p: 2.5 }, children: [_jsx(Typography, { variant: "h6", children: "Serve & Rally" }), _jsxs(Stack, { spacing: 1, sx: { mt: 1.5 }, children: [_jsxs(Typography, { children: ["Total Points Won: ", playerStat?.totalPointsWon ?? 0] }), _jsxs(Typography, { children: ["Serve Mistakes: ", playerStat?.serveMistakes ?? 0] }), _jsxs(Typography, { children: ["Tracked Shots: ", playerStat?.totalTrackedShots ?? 0] })] })] }) }), _jsx(Grid, { size: { xs: 12, md: 3 }, children: _jsxs(Paper, { sx: { p: 2.5 }, children: [_jsx(Typography, { variant: "h6", children: "Player Info" }), _jsxs(Stack, { spacing: 1, sx: { mt: 1.5 }, children: [_jsxs(Typography, { children: ["Skill: ", player?.skillLevel] }), _jsxs(Typography, { children: ["Phone: ", player?.phone] }), _jsxs(Typography, { children: ["Email: ", player?.email] })] })] }) })] }), _jsxs(Paper, { sx: { p: 2.5 }, children: [_jsx(Typography, { variant: "h6", children: "Tournament Shot Comparison" }), _jsxs(Stack, { direction: "row", spacing: 1, flexWrap: "wrap", useFlexGap: true, sx: { mt: 1.5 }, children: [_jsx(Chip, { label: `Smash ${playerStat?.shotPercentages.smash ?? 0}%` }), _jsx(Chip, { label: `Drop ${playerStat?.shotPercentages.drop ?? 0}%` }), _jsx(Chip, { label: `Push ${playerStat?.shotPercentages.push ?? 0}%` }), _jsx(Chip, { label: `Clear ${playerStat?.shotPercentages.clear ?? 0}%` }), _jsx(Chip, { label: `Drive ${playerStat?.shotPercentages.drive ?? 0}%` }), _jsx(Chip, { label: `Lift ${playerStat?.shotPercentages.lift ?? 0}%` }), _jsx(Chip, { label: `Net ${playerStat?.shotPercentages.net ?? 0}%` }), _jsx(Chip, { label: `Other ${playerStat?.shotPercentages.other ?? 0}%` })] })] }), _jsxs(Paper, { sx: { p: 2.5 }, children: [_jsx(Typography, { variant: "h6", children: "Overall Stats" }), _jsxs(Stack, { spacing: 1, sx: { mt: 1.5 }, children: [_jsxs(Typography, { children: ["Matches Played: ", overallStats?.matchesPlayed ?? 0] }), _jsxs(Typography, { children: ["Matches Won: ", overallStats?.matchesWon ?? 0] }), _jsxs(Typography, { children: ["Matches Lost: ", overallStats?.matchesLost ?? 0] }), _jsxs(Typography, { children: ["Points Won: ", overallStats?.pointsWon ?? 0] }), _jsxs(Typography, { children: ["Points Lost: ", overallStats?.pointsLost ?? 0] }), _jsxs(Typography, { children: ["Serve Mistakes: ", overallStats?.serveMistakes ?? 0] }), _jsxs(Typography, { color: "text.secondary", children: ["Compared by ", overallStats?.comparedBy === "EMAIL" ? "player email across tournaments" : "current player record only"] })] }), _jsxs(Stack, { direction: "row", spacing: 1, flexWrap: "wrap", useFlexGap: true, sx: { mt: 1.5 }, children: [_jsx(Chip, { label: `Smash ${overallStats?.shotPercentages.smash ?? 0}%` }), _jsx(Chip, { label: `Drop ${overallStats?.shotPercentages.drop ?? 0}%` }), _jsx(Chip, { label: `Push ${overallStats?.shotPercentages.push ?? 0}%` }), _jsx(Chip, { label: `Clear ${overallStats?.shotPercentages.clear ?? 0}%` })] })] }), _jsxs(Paper, { sx: { p: 2.5 }, children: [_jsx(Typography, { variant: "h6", children: "Match History" }), _jsx(Stack, { spacing: 1.25, sx: { mt: 1.5 }, children: finalizedMatches.length === 0 ? (_jsx(Typography, { color: "text.secondary", children: "No completed matches recorded yet." })) : (finalizedMatches
                            .slice()
                            .sort((left, right) => new Date(right.scheduledAt).getTime() - new Date(left.scheduledAt).getTime())
                            .map((match) => (_jsxs(Paper, { variant: "outlined", sx: { p: 1.5 }, children: [_jsx(Typography, { fontWeight: 700, children: new Date(match.scheduledAt).toLocaleString() }), _jsx(Typography, { color: "text.secondary", children: renderMatchOutcome(match, tournament?.players ?? [], tournament?.teams ?? []) })] }, match.id)))) })] })] }));
}
