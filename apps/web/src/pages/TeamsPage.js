import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Alert, Button, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import Grid from "@mui/material/Grid2";
import { useEffect, useState } from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import { api } from "../api/client";
export function TeamsPage() {
    const { id = "" } = useParams();
    const [tournament, setTournament] = useState(null);
    const [error, setError] = useState(null);
    const [editingTeamId, setEditingTeamId] = useState(null);
    const [teamName, setTeamName] = useState("");
    const [firstPlayerId, setFirstPlayerId] = useState("");
    const [secondPlayerId, setSecondPlayerId] = useState("");
    const assignedPlayerIds = new Set((tournament?.teams ?? [])
        .filter((team) => team.id !== editingTeamId)
        .flatMap((team) => (team.players ?? []).map((entry) => entry.player.id)));
    const availablePlayers = (tournament?.players ?? []).filter((player) => !assignedPlayerIds.has(player.id));
    const canCreateNewTeam = editingTeamId !== null || availablePlayers.length >= 2;
    const load = async () => {
        try {
            setTournament(await api.getTournament(id));
            setError(null);
        }
        catch (reason) {
            setError(reason.message);
        }
    };
    useEffect(() => {
        void load();
    }, [id]);
    const startEditing = (team) => {
        setEditingTeamId(team.id);
        setTeamName(team.name);
        setFirstPlayerId(team.players?.[0]?.player.id ?? "");
        setSecondPlayerId(team.players?.[1]?.player.id ?? "");
    };
    const cancelEditing = () => {
        setEditingTeamId(null);
        setTeamName("");
        setFirstPlayerId("");
        setSecondPlayerId("");
    };
    const createTeam = async () => {
        if (!teamName.trim()) {
            setError("Team name is required.");
            return;
        }
        if (!firstPlayerId || !secondPlayerId) {
            setError("Select two players for the team.");
            return;
        }
        if (firstPlayerId === secondPlayerId) {
            setError("A doubles team must have two different players.");
            return;
        }
        try {
            if (editingTeamId) {
                await api.updateTeam(editingTeamId, {
                    name: teamName.trim(),
                    playerIds: [firstPlayerId, secondPlayerId]
                });
            }
            else {
                await api.addTeam(id, {
                    name: teamName.trim(),
                    playerIds: [firstPlayerId, secondPlayerId]
                });
            }
            cancelEditing();
            await load();
        }
        catch (reason) {
            setError(reason.message);
        }
    };
    if (!tournament) {
        return _jsx(Typography, { children: "Loading teams..." });
    }
    if (tournament.format !== "ROUND_ROBIN_DOUBLES") {
        return (_jsxs(Stack, { spacing: 3, children: [_jsxs(Stack, { direction: "row", justifyContent: "space-between", alignItems: "center", children: [_jsx(Typography, { variant: "h4", children: "Teams" }), _jsx(Button, { component: RouterLink, to: `/tournaments/${id}`, variant: "outlined", children: "Back to Tournament" })] }), _jsx(Alert, { severity: "info", children: "Teams are only used for round robin doubles tournaments. Register players first, then switch the tournament format to doubles if needed." })] }));
    }
    return (_jsxs(Stack, { spacing: 3, children: [_jsxs(Stack, { direction: "row", justifyContent: "space-between", alignItems: "center", children: [_jsx(Typography, { variant: "h4", children: "Doubles Teams" }), _jsx(Button, { component: RouterLink, to: `/tournaments/${id}`, variant: "outlined", children: "Back to Tournament" })] }), error ? _jsx(Alert, { severity: "error", children: error }) : null, _jsx(Alert, { severity: "info", children: "Register individual players first. Then create fixed pairs here. Fixture generation for doubles will use these teams, not single players." }), !editingTeamId && (tournament.players ?? []).length === 0 ? (_jsx(Alert, { severity: "warning", children: "Add players before adding a team." })) : null, !editingTeamId && (tournament.players ?? []).length > 0 && availablePlayers.length < 2 ? (_jsx(Alert, { severity: "warning", children: "All available players are already assigned. Edit an existing team to make changes." })) : null, _jsx(Paper, { sx: { p: 3 }, children: _jsxs(Stack, { spacing: 2, children: [_jsx(TextField, { fullWidth: true, label: "Team Name", value: teamName, onChange: (event) => setTeamName(event.target.value), placeholder: "Example: Arjun / Vikram", disabled: !canCreateNewTeam }), _jsxs(Grid, { container: true, spacing: 2, children: [_jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(TextField, { select: true, fullWidth: true, label: "Player 1", value: firstPlayerId, onChange: (event) => setFirstPlayerId(event.target.value), disabled: !canCreateNewTeam, children: (tournament.players ?? []).map((player) => (_jsx(MenuItem, { value: player.id, disabled: (secondPlayerId !== "" && secondPlayerId === player.id) ||
                                                assignedPlayerIds.has(player.id), children: player.name }, player.id))) }) }), _jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(TextField, { select: true, fullWidth: true, label: "Player 2", value: secondPlayerId, onChange: (event) => setSecondPlayerId(event.target.value), disabled: !canCreateNewTeam, children: (tournament.players ?? []).map((player) => (_jsx(MenuItem, { value: player.id, disabled: (firstPlayerId !== "" && firstPlayerId === player.id) ||
                                                assignedPlayerIds.has(player.id), children: player.name }, player.id))) }) })] }), _jsxs(Stack, { direction: "row", justifyContent: "flex-end", children: [_jsx(Button, { variant: "contained", onClick: createTeam, disabled: !canCreateNewTeam, children: editingTeamId ? "Save Team" : "Create Team" }), editingTeamId ? (_jsx(Button, { variant: "text", onClick: cancelEditing, sx: { ml: 1 }, children: "Cancel" })) : null] })] }) }), _jsxs(Stack, { spacing: 1, children: [(tournament.teams ?? []).map((team) => (_jsxs(Paper, { sx: { p: 2 }, children: [_jsx(Typography, { children: team.name }), _jsx(Typography, { color: "text.secondary", children: (team.players ?? []).map((entry) => entry.player.name).join(" / ") || "No players assigned" }), _jsx(Button, { size: "small", sx: { mt: 1 }, onClick: () => startEditing(team), children: "Edit" })] }, team.id))), (!tournament.teams || tournament.teams.length === 0) ? (_jsx(Paper, { sx: { p: 2 }, children: _jsx(Typography, { color: "text.secondary", children: "No doubles teams created yet." }) })) : null] })] }));
}
