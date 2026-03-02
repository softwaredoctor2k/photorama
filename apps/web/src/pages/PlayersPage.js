import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, Button, Checkbox, Chip, FormControlLabel, Paper, Stack, TextField, Typography } from "@mui/material";
import Grid from "@mui/material/Grid2";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import { z } from "zod";
import { api } from "../api/client";
const playerFormSchema = z.object({
    firstName: z.string().trim().min(2, "First name is required."),
    lastName: z.string().trim().min(1, "Last name is required."),
    age: z.coerce.number().int().min(5, "Age must be at least 5.").max(90, "Age must be 90 or below."),
    isJunior: z.boolean().default(false),
    shareStatsPublic: z.boolean().default(false),
    skillLevel: z.string().trim().min(2, "Skill level is required."),
    phone: z.string().trim().min(7, "Phone number is required."),
    email: z.string().trim().email("Enter a valid email address.")
});
const emptyFormValues = {
    firstName: "",
    lastName: "",
    age: undefined,
    isJunior: false,
    shareStatsPublic: false,
    skillLevel: "",
    phone: "",
    email: ""
};
export function PlayersPage() {
    const { id = "" } = useParams();
    const navigate = useNavigate();
    const [tournament, setTournament] = useState(null);
    const [playerStats, setPlayerStats] = useState([]);
    const [error, setError] = useState(null);
    const [editingPlayerId, setEditingPlayerId] = useState(null);
    const { register, control, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
        resolver: zodResolver(playerFormSchema),
        defaultValues: emptyFormValues
    });
    const load = async () => {
        try {
            const [nextTournament, nextStats] = await Promise.all([
                api.getTournament(id),
                api.getPlayerStats(id)
            ]);
            setTournament(nextTournament);
            setPlayerStats(nextStats);
            setError(null);
        }
        catch (reason) {
            setError(reason.message);
        }
    };
    useEffect(() => {
        void load();
    }, [id]);
    const splitPlayerName = (name) => {
        const parts = name.trim().split(/\s+/).filter(Boolean);
        return {
            firstName: parts[0] ?? "",
            lastName: parts.slice(1).join(" ") || ""
        };
    };
    const startEditing = (player) => {
        const splitName = splitPlayerName(player.name);
        setEditingPlayerId(player.id);
        reset({
            firstName: splitName.firstName,
            lastName: splitName.lastName,
            age: player.age,
            isJunior: player.isJunior,
            shareStatsPublic: player.shareStatsPublic,
            skillLevel: player.skillLevel,
            phone: player.phone,
            email: player.email ?? ""
        });
        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };
    const resetFormForNewPlayer = () => {
        setEditingPlayerId(null);
        reset(emptyFormValues);
    };
    const onSubmit = async (values) => {
        try {
            const payload = {
                name: `${values.firstName.trim()} ${values.lastName.trim()}`.trim(),
                age: values.age,
                isJunior: values.isJunior,
                shareStatsPublic: values.shareStatsPublic,
                skillLevel: values.skillLevel.trim(),
                phone: values.phone.trim(),
                email: values.email.trim()
            };
            if (editingPlayerId) {
                await api.updatePlayer(editingPlayerId, payload);
            }
            else {
                await api.addPlayer(id, payload);
            }
            resetFormForNewPlayer();
            await load();
        }
        catch (reason) {
            setError(reason.message);
        }
    };
    const statsByPlayerId = useMemo(() => new Map(playerStats.map((entry) => [entry.playerId, entry])), [playerStats]);
    const orderedPlayers = useMemo(() => {
        const players = [...(tournament?.players ?? [])];
        return players.sort((left, right) => {
            const leftFirstName = splitPlayerName(left.name).firstName.toLowerCase();
            const rightFirstName = splitPlayerName(right.name).firstName.toLowerCase();
            if (leftFirstName !== rightFirstName) {
                return leftFirstName.localeCompare(rightFirstName);
            }
            return left.name.localeCompare(right.name);
        });
    }, [tournament?.players]);
    return (_jsxs(Stack, { spacing: 3, children: [_jsxs(Stack, { direction: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", useFlexGap: true, children: [_jsxs(Stack, { spacing: 0.5, children: [_jsx(Typography, { variant: "h4", children: "Tournament Players" }), _jsx(Typography, { color: "text.secondary", children: "These players belong only to this tournament. Use the global Players page for the shared player directory." })] }), _jsx(Button, { component: RouterLink, to: `/tournaments/${id}`, variant: "outlined", children: "Back to Tournament" })] }), error ? _jsx(Alert, { severity: "error", children: error }) : null, _jsxs(Grid, { container: true, spacing: 3, alignItems: "flex-start", children: [_jsx(Grid, { size: { xs: 12, md: 4 }, children: _jsx(Paper, { sx: { p: 3, position: { md: "sticky" }, top: { md: 96 } }, children: _jsxs(Stack, { spacing: 2.5, children: [_jsxs(Stack, { direction: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", useFlexGap: true, children: [_jsx(Typography, { variant: "h6", children: editingPlayerId ? "Edit Player Details" : "New Player" }), _jsx(Button, { variant: "text", onClick: resetFormForNewPlayer, children: "Add New Player" })] }), _jsx("form", { onSubmit: handleSubmit(onSubmit), children: _jsxs(Stack, { spacing: 2, children: [_jsx(TextField, { fullWidth: true, required: true, label: "First Name", InputLabelProps: { shrink: true }, ...register("firstName"), error: Boolean(errors.firstName), helperText: errors.firstName?.message }), _jsx(TextField, { fullWidth: true, required: true, label: "Last Name", InputLabelProps: { shrink: true }, ...register("lastName"), error: Boolean(errors.lastName), helperText: errors.lastName?.message }), _jsx(TextField, { fullWidth: true, required: true, label: "Age", type: "number", InputLabelProps: { shrink: true }, ...register("age", { valueAsNumber: true }), error: Boolean(errors.age), helperText: errors.age?.message }), _jsx(Controller, { name: "isJunior", control: control, render: ({ field }) => (_jsx(FormControlLabel, { control: _jsx(Checkbox, { checked: Boolean(field.value), onChange: (event) => field.onChange(event.target.checked) }), label: "Kid / Junior Player (Parent Zone enabled)" })) }), _jsx(Controller, { name: "shareStatsPublic", control: control, render: ({ field }) => (_jsx(FormControlLabel, { control: _jsx(Checkbox, { checked: Boolean(field.value), onChange: (event) => field.onChange(event.target.checked) }), label: "Share player stats in the global player page" })) }), _jsx(TextField, { fullWidth: true, required: true, label: "Skill Level", InputLabelProps: { shrink: true }, ...register("skillLevel"), error: Boolean(errors.skillLevel), helperText: errors.skillLevel?.message }), _jsx(TextField, { fullWidth: true, required: true, label: "Phone Number", InputLabelProps: { shrink: true }, ...register("phone"), error: Boolean(errors.phone), helperText: errors.phone?.message }), _jsx(TextField, { fullWidth: true, required: true, label: "Email Address", InputLabelProps: { shrink: true }, ...register("email"), error: Boolean(errors.email), helperText: errors.email?.message }), _jsxs(Stack, { direction: { xs: "column", sm: "row" }, spacing: 1.5, children: [_jsx(Button, { type: "submit", variant: "contained", disabled: isSubmitting, children: editingPlayerId ? "Save Player" : "Add Player" }), editingPlayerId ? (_jsx(Button, { type: "button", variant: "outlined", onClick: resetFormForNewPlayer, children: "Clear Form" })) : null] })] }) })] }) }) }), _jsx(Grid, { size: { xs: 12, md: 8 }, children: _jsxs(Stack, { spacing: 2, children: [_jsxs(Typography, { variant: "h6", children: ["Existing Players (", tournament?.players?.length ?? 0, ")"] }), orderedPlayers.length === 0 ? (_jsx(Alert, { severity: "info", children: "Add players to start building the tournament roster." })) : (orderedPlayers.map((player) => {
                                    const stats = statsByPlayerId.get(player.id);
                                    const isEditing = editingPlayerId === player.id;
                                    return (_jsx(Paper, { sx: {
                                            p: 2.5,
                                            cursor: "pointer",
                                            border: isEditing ? "1px solid" : "1px solid transparent",
                                            borderColor: isEditing ? "primary.main" : "divider"
                                        }, onClick: () => startEditing(player), children: _jsxs(Stack, { spacing: 1.5, children: [_jsxs(Stack, { direction: "row", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", useFlexGap: true, children: [_jsxs("div", { children: [_jsx(Typography, { variant: "h6", children: player.name }), _jsxs(Typography, { color: "text.secondary", children: [player.skillLevel, " \u00B7 ", player.age, " years"] }), _jsx(Typography, { color: "text.secondary", children: player.phone }), _jsx(Typography, { color: "text.secondary", children: player.email })] }), _jsxs(Stack, { direction: "row", spacing: 1, flexWrap: "wrap", useFlexGap: true, children: [player.isJunior ? _jsx(Chip, { size: "small", color: "secondary", label: "Kid Player" }) : null, player.shareStatsPublic ? (_jsx(Chip, { size: "small", color: "success", label: "Shared Stats" })) : null, isEditing ? _jsx(Chip, { size: "small", color: "primary", label: "Loaded in form" }) : null] })] }), stats ? (_jsxs(Stack, { spacing: 1, children: [_jsxs(Stack, { direction: "row", spacing: 1, flexWrap: "wrap", useFlexGap: true, children: [_jsx(Chip, { size: "small", label: `Points Won ${stats.totalPointsWon}` }), _jsx(Chip, { size: "small", label: `Tracked Shots ${stats.totalTrackedShots}` }), _jsx(Chip, { size: "small", label: `Serve Mistakes ${stats.serveMistakes}` })] }), _jsxs(Typography, { variant: "body2", color: "text.secondary", children: ["Shot Mix: Smash ", stats.shotPercentages.smash, "% \u00B7 Drop ", stats.shotPercentages.drop, "% \u00B7 Push ", stats.shotPercentages.push, "% \u00B7 Clear ", stats.shotPercentages.clear, "%"] })] })) : (_jsx(Typography, { variant: "body2", color: "text.secondary", children: "No live-scoring stats recorded yet." })), _jsxs(Stack, { direction: { xs: "column", sm: "row" }, spacing: 1.5, children: [_jsx(Button, { size: "small", variant: "outlined", onClick: (event) => {
                                                                event.stopPropagation();
                                                                startEditing(player);
                                                            }, children: "Load Into Form" }), _jsx(Button, { size: "small", variant: "contained", onClick: (event) => {
                                                                event.stopPropagation();
                                                                navigate(`/tournaments/${id}/players/${player.id}`);
                                                            }, children: "View Stats" }), player.isJunior ? (_jsx(Button, { size: "small", variant: "outlined", onClick: (event) => {
                                                                event.stopPropagation();
                                                                navigate(`/tournaments/${id}/players/${player.id}/parent-zone`);
                                                            }, children: "Parent Zone" })) : null] })] }) }, player.id));
                                }))] }) })] })] }));
}
