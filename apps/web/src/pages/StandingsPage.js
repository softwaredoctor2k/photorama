import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Alert, Button, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import { api } from "../api/client";
export function StandingsPage() {
    const { id = "" } = useParams();
    const [rows, setRows] = useState([]);
    const [tournament, setTournament] = useState(null);
    const [error, setError] = useState(null);
    useEffect(() => {
        Promise.all([api.getTournament(id), api.getStandings(id)])
            .then(([nextTournament, nextRows]) => {
            setTournament(nextTournament);
            setRows(nextRows);
            setError(null);
        })
            .catch((reason) => setError(reason.message));
    }, [id]);
    return (_jsxs(Stack, { spacing: 3, children: [_jsxs(Stack, { direction: "row", justifyContent: "space-between", alignItems: "center", children: [_jsxs(Stack, { spacing: 0.5, children: [_jsx(Typography, { variant: "h4", children: tournament?.name ? `${tournament.name} Standings` : "Standings" }), tournament ? (_jsx(Typography, { color: "text.secondary", children: tournament.format === "ROUND_ROBIN_DOUBLES"
                                    ? "Tournament standings by doubles team"
                                    : "Tournament standings by player" })) : null] }), _jsx(Button, { component: RouterLink, to: `/tournaments/${id}`, variant: "outlined", children: "Back to Tournament" })] }), error ? _jsx(Alert, { severity: "error", children: error }) : null, _jsx(Paper, { children: _jsxs(Table, { children: [_jsx(TableHead, { children: _jsxs(TableRow, { children: [_jsx(TableCell, { children: tournament?.format === "ROUND_ROBIN_DOUBLES" ? "Team" : "Player" }), _jsx(TableCell, { children: "Played" }), _jsx(TableCell, { children: "Wins" }), _jsx(TableCell, { children: "Losses" }), _jsx(TableCell, { children: "Point Diff" })] }) }), _jsx(TableBody, { children: rows.map((row) => (_jsxs(TableRow, { children: [_jsx(TableCell, { children: row.name }), _jsx(TableCell, { children: row.played }), _jsx(TableCell, { children: row.wins }), _jsx(TableCell, { children: row.losses }), _jsx(TableCell, { children: row.pointDifference })] }, row.participantId))) })] }) })] }));
}
