import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Alert, Button, Card, CardContent, Stack, Typography } from "@mui/material";
import Grid from "@mui/material/Grid2";
import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { api } from "../api/client";
export function HomePage() {
    const { user } = useAuth();
    const [tournaments, setTournaments] = useState([]);
    const [error, setError] = useState(null);
    useEffect(() => {
        api.listTournaments().then(setTournaments).catch((reason) => setError(reason.message));
    }, []);
    const now = new Date();
    const liveTournaments = tournaments.filter((tournament) => {
        const start = new Date(tournament.startDate);
        const end = new Date(tournament.endDate);
        return start <= now && end >= now;
    });
    const upcomingTournaments = tournaments.filter((tournament) => new Date(tournament.startDate) > now);
    const completedTournaments = tournaments.filter((tournament) => new Date(tournament.endDate) < now);
    const renderTournamentSection = (title, items, emptyLabel) => (_jsxs(Stack, { spacing: 2, children: [_jsx(Typography, { variant: "h5", children: title }), items.length === 0 ? (_jsx(Alert, { severity: "info", children: emptyLabel })) : (_jsx(Grid, { container: true, spacing: 2, children: items.map((tournament) => (_jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(Card, { children: _jsxs(CardContent, { children: [_jsx(Typography, { variant: "h6", children: tournament.name }), _jsxs(Typography, { color: "text.secondary", children: ["Venue: ", tournament.location] }), _jsxs(Typography, { sx: { mt: 1 }, children: ["Format: ", tournament.format.replaceAll("_", " ")] }), _jsxs(Typography, { color: "text.secondary", sx: { mt: 1 }, children: [new Date(tournament.startDate).toLocaleDateString(), " to", " ", new Date(tournament.endDate).toLocaleDateString()] }), _jsx(Button, { component: RouterLink, to: `/tournaments/${tournament.id}`, sx: { mt: 2 }, children: "Manage" })] }) }) }, tournament.id))) }))] }));
    return (_jsxs(Stack, { spacing: 3, children: [_jsxs(Stack, { direction: "row", justifyContent: "space-between", alignItems: "center", children: [_jsxs(Stack, { spacing: 0.5, children: [_jsx(Typography, { variant: "h4", children: "Tournament Directory" }), _jsx(Typography, { color: "text.secondary", children: user?.role === "PLATFORM_ADMIN"
                                    ? "Platform admin can view every tournament."
                                    : "Tournament admins only see assigned tournaments." })] }), user?.role === "PLATFORM_ADMIN" ? (_jsx(Button, { component: RouterLink, to: "/admin/tournament-admins", variant: "outlined", children: "Manage Tournament Admins" })) : null] }), error ? _jsx(Alert, { severity: "error", children: error }) : null, renderTournamentSection("Current Live Tournaments", liveTournaments, "No tournament is currently live."), renderTournamentSection("Upcoming Tournaments", upcomingTournaments, "No upcoming tournaments are scheduled."), renderTournamentSection("Completed Tournaments", completedTournaments, "No tournaments have been completed yet.")] }));
}
