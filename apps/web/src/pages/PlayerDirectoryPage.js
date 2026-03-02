import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Alert, Button, Card, CardContent, Chip, Stack, TextField, Typography } from "@mui/material";
import Grid from "@mui/material/Grid2";
import { useEffect, useMemo, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { api } from "../api/client";
export function PlayerDirectoryPage() {
    const [players, setPlayers] = useState([]);
    const [search, setSearch] = useState("");
    const [error, setError] = useState(null);
    const load = async (query) => {
        try {
            const nextPlayers = await api.listPlayers(query);
            setPlayers(nextPlayers);
            setError(null);
        }
        catch (reason) {
            setError(reason.message);
        }
    };
    useEffect(() => {
        void load();
    }, []);
    const filteredPlayers = useMemo(() => players, [players]);
    const handleSearchChange = async (event) => {
        const nextValue = event.target.value;
        setSearch(nextValue);
        await load(nextValue);
    };
    return (_jsxs(Stack, { spacing: 3, children: [_jsxs(Stack, { direction: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", useFlexGap: true, children: [_jsxs(Stack, { spacing: 0.5, children: [_jsx(Typography, { variant: "h4", children: "Player Directory" }), _jsx(Typography, { color: "text.secondary", children: "This page shows only players who opted in to share their stats on the global player page." })] }), _jsx(Button, { component: RouterLink, to: "/tournaments", variant: "outlined", children: "Back to Tournaments" })] }), _jsx(TextField, { fullWidth: true, label: "Search Players", value: search, onChange: (event) => void handleSearchChange(event), placeholder: "Search by player name or email" }), error ? _jsx(Alert, { severity: "error", children: error }) : null, filteredPlayers.length === 0 ? (_jsx(Alert, { severity: "info", children: "No shared player profiles found." })) : (_jsx(Grid, { container: true, spacing: 2, children: filteredPlayers.map((player) => (_jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(Card, { sx: { height: "100%" }, children: _jsx(CardContent, { children: _jsxs(Stack, { spacing: 1.5, children: [_jsxs(Stack, { direction: "row", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", useFlexGap: true, children: [_jsxs("div", { children: [_jsx(Typography, { variant: "h6", children: player.name }), _jsxs(Typography, { color: "text.secondary", children: [player.skillLevel, " \u00B7 ", player.age, " years"] }), _jsx(Typography, { color: "text.secondary", children: player.email })] }), _jsxs(Stack, { direction: "row", spacing: 1, flexWrap: "wrap", useFlexGap: true, children: [player.isJunior ? _jsx(Chip, { size: "small", color: "secondary", label: "Kid Player" }) : null, _jsx(Chip, { size: "small", color: "success", label: "Shared" })] })] }), _jsxs(Typography, { color: "text.secondary", children: ["Tournaments: ", player.tournaments.map((entry) => entry.name).join(", ")] }), _jsxs(Stack, { direction: "row", spacing: 1, flexWrap: "wrap", useFlexGap: true, children: [_jsx(Chip, { size: "small", label: `Matches ${player.matchesPlayed}` }), _jsx(Chip, { size: "small", label: `Wins ${player.matchesWon}` }), _jsx(Chip, { size: "small", label: `Losses ${player.matchesLost}` }), _jsx(Chip, { size: "small", label: `Serve Mistakes ${player.serveMistakes}` })] }), _jsxs(Typography, { variant: "body2", color: "text.secondary", children: ["Points Won ", player.pointsWon, " \u00B7 Points Lost ", player.pointsLost, " \u00B7 Tracked Points ", player.totalPointsWon] }), player.tournaments[0] ? (_jsxs(Stack, { direction: { xs: "column", sm: "row" }, spacing: 1.25, children: [_jsx(Button, { component: RouterLink, to: `/tournaments/${player.tournaments[0].id}/players/${player.playerId}`, variant: "contained", size: "small", children: "Open Player Stats" }), player.isJunior ? (_jsx(Button, { component: RouterLink, to: `/tournaments/${player.tournaments[0].id}/players/${player.playerId}/parent-zone`, variant: "outlined", size: "small", children: "Parent Zone" })) : null] })) : null] }) }) }) }, player.playerId))) }))] }));
}
