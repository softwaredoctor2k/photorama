import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { zodResolver } from "@hookform/resolvers/zod";
import { Box, Button, Checkbox, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import Grid from "@mui/material/Grid2";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
const dayOptions = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const pointsOptions = [11, 15, 21, 30];
const bestOfOptions = [1, 3, 5];
const courtCountOptions = [1, 2, 3, 4, 5, 6];
const matchDurationOptions = [15, 20, 25, 30, 40, 45, 60];
const sessionMinutesOptions = [60, 90, 120, 180, 240];
const fixtureOrderOptions = [
    { label: "Balanced Draw", value: "balanced-draw" },
    { label: "Club Standard", value: "club-standard" },
    { label: "Weekend Ladder", value: "weekend-ladder" },
    { label: "League Rotation", value: "league-rotation" }
];
const schema = z
    .object({
    name: z.string().min(2),
    managerName: z.string().min(2, "Enter the tournament manager name."),
    location: z.string().min(2),
    startDate: z.string().min(1),
    endDate: z.string().min(1),
    format: z.enum(["ROUND_ROBIN_SINGLES", "ROUND_ROBIN_DOUBLES", "KNOCKOUT_SINGLES"]),
    pointsPerGame: z.coerce.number().int().min(11),
    bestOf: z.coerce.number().int().min(1),
    courtCount: z.coerce.number().int().min(1),
    matchDuration: z.coerce.number().int().min(10),
    sessionMinutes: z.coerce.number().int().min(60),
    daysOfWeek: z.array(z.enum(dayOptions)).min(1, "Select at least one day."),
    startTime: z.string().min(1),
    endTime: z.string().min(1),
    randomSeed: z.string().min(1),
    adminPinHint: z.string().optional()
})
    .refine((values) => new Date(values.startDate).getTime() < new Date(values.endDate).getTime(), {
    path: ["endDate"],
    message: "End must be after start"
})
    .refine((values) => values.startTime < values.endTime, {
    path: ["endTime"],
    message: "Window end must be after window start"
});
export const tournamentFormSchema = schema;
export function TournamentFormWizard({ onSubmit, submitting }) {
    const { register, handleSubmit, control, formState: { errors } } = useForm({
        resolver: zodResolver(schema),
        defaultValues: {
            format: "ROUND_ROBIN_SINGLES",
            pointsPerGame: 21,
            bestOf: 3,
            courtCount: 2,
            matchDuration: 20,
            sessionMinutes: 60,
            daysOfWeek: ["SAT"],
            startTime: "09:00",
            endTime: "10:00",
            randomSeed: "balanced-draw",
            managerName: "",
            adminPinHint: ""
        }
    });
    return (_jsxs(Paper, { sx: { p: 3 }, children: [_jsx(Typography, { variant: "h4", gutterBottom: true, children: "Create Tournament" }), _jsxs(Box, { component: "form", onSubmit: handleSubmit(onSubmit), sx: { display: "flex", flexDirection: "column", gap: 3 }, children: [_jsx(Paper, { variant: "outlined", sx: { p: 2.5 }, children: _jsxs(Stack, { spacing: 2, children: [_jsx(Typography, { variant: "h6", children: "Tournament Basics" }), _jsxs(Grid, { container: true, spacing: 2, children: [_jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(TextField, { fullWidth: true, label: "Tournament Name", ...register("name"), error: Boolean(errors.name), helperText: errors.name?.message }) }), _jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(TextField, { fullWidth: true, label: "Tournament Manager Name", ...register("managerName"), error: Boolean(errors.managerName), helperText: errors.managerName?.message ?? "Name of the organizer running this tournament." }) }), _jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(TextField, { fullWidth: true, label: "Location", ...register("location"), error: Boolean(errors.location), helperText: errors.location?.message }) }), _jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(TextField, { fullWidth: true, type: "datetime-local", label: "Start", InputLabelProps: { shrink: true }, ...register("startDate"), error: Boolean(errors.startDate), helperText: errors.startDate?.message }) }), _jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(TextField, { fullWidth: true, type: "datetime-local", label: "End", InputLabelProps: { shrink: true }, ...register("endDate"), error: Boolean(errors.endDate), helperText: errors.endDate?.message }) }), _jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsxs(TextField, { select: true, fullWidth: true, label: "Format", defaultValue: "ROUND_ROBIN_SINGLES", ...register("format"), error: Boolean(errors.format), helperText: errors.format?.message, children: [_jsx(MenuItem, { value: "ROUND_ROBIN_SINGLES", children: "Round Robin Singles" }), _jsx(MenuItem, { value: "ROUND_ROBIN_DOUBLES", children: "Round Robin Doubles" }), _jsx(MenuItem, { value: "KNOCKOUT_SINGLES", children: "Knockout Singles" })] }) }), _jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(TextField, { select: true, fullWidth: true, label: "Fixture Order Key", defaultValue: "balanced-draw", ...register("randomSeed"), error: Boolean(errors.randomSeed), helperText: "Choose how fixture order should repeat when you regenerate.", children: fixtureOrderOptions.map((option) => (_jsx(MenuItem, { value: option.value, children: option.label }, option.value))) }) })] })] }) }), _jsx(Paper, { variant: "outlined", sx: { p: 2.5 }, children: _jsxs(Stack, { spacing: 2, children: [_jsx(Typography, { variant: "h6", children: "Format Rules" }), _jsxs(Grid, { container: true, spacing: 2, children: [_jsx(Grid, { size: { xs: 12, sm: 6, md: 3 }, children: _jsx(TextField, { select: true, fullWidth: true, label: "Points Per Game", defaultValue: 21, ...register("pointsPerGame"), error: Boolean(errors.pointsPerGame), helperText: errors.pointsPerGame?.message, children: pointsOptions.map((value) => (_jsx(MenuItem, { value: value, children: value }, value))) }) }), _jsx(Grid, { size: { xs: 12, sm: 6, md: 3 }, children: _jsx(TextField, { select: true, fullWidth: true, label: "Best Of", defaultValue: 3, ...register("bestOf"), error: Boolean(errors.bestOf), helperText: errors.bestOf?.message, children: bestOfOptions.map((value) => (_jsx(MenuItem, { value: value, children: value }, value))) }) }), _jsx(Grid, { size: { xs: 12, sm: 6, md: 3 }, children: _jsx(TextField, { select: true, fullWidth: true, label: "Courts", defaultValue: 2, ...register("courtCount"), error: Boolean(errors.courtCount), helperText: errors.courtCount?.message, children: courtCountOptions.map((value) => (_jsx(MenuItem, { value: value, children: value }, value))) }) }), _jsx(Grid, { size: { xs: 12, sm: 6, md: 3 }, children: _jsx(TextField, { select: true, fullWidth: true, label: "Match Duration (Minutes)", defaultValue: 20, ...register("matchDuration"), error: Boolean(errors.matchDuration), helperText: errors.matchDuration?.message, children: matchDurationOptions.map((value) => (_jsx(MenuItem, { value: value, children: value }, value))) }) })] })] }) }), _jsx(Paper, { variant: "outlined", sx: { p: 2.5 }, children: _jsxs(Stack, { spacing: 2, children: [_jsx(Typography, { variant: "h6", children: "Schedule" }), _jsxs(Grid, { container: true, spacing: 2, children: [_jsx(Grid, { size: { xs: 12, md: 4 }, children: _jsx(TextField, { select: true, fullWidth: true, label: "Session Length", defaultValue: 60, ...register("sessionMinutes"), error: Boolean(errors.sessionMinutes), helperText: errors.sessionMinutes?.message, children: sessionMinutesOptions.map((value) => (_jsxs(MenuItem, { value: value, children: [value, " minutes"] }, value))) }) }), _jsx(Grid, { size: { xs: 12, md: 4 }, children: _jsx(TextField, { fullWidth: true, type: "time", label: "Window Start", InputLabelProps: { shrink: true }, ...register("startTime"), error: Boolean(errors.startTime), helperText: errors.startTime?.message }) }), _jsx(Grid, { size: { xs: 12, md: 4 }, children: _jsx(TextField, { fullWidth: true, type: "time", label: "Window End", InputLabelProps: { shrink: true }, ...register("endTime"), error: Boolean(errors.endTime), helperText: errors.endTime?.message }) }), _jsx(Grid, { size: 12, children: _jsx(Controller, { name: "daysOfWeek", control: control, render: ({ field }) => (_jsx(TextField, { select: true, fullWidth: true, label: "Tournament Days", value: field.value, onChange: (event) => {
                                                        const value = event.target.value;
                                                        field.onChange(typeof value === "string" ? value.split(",") : value);
                                                    }, error: Boolean(errors.daysOfWeek), helperText: errors.daysOfWeek?.message ?? "Select one or more days.", SelectProps: {
                                                        multiple: true,
                                                        renderValue: (selected) => selected.join(", ")
                                                    }, children: dayOptions.map((day) => (_jsxs(MenuItem, { value: day, children: [_jsx(Checkbox, { checked: field.value.includes(day) }), day] }, day))) })) }) }), _jsx(Grid, { size: 12, children: _jsx(TextField, { fullWidth: true, label: "Admin Note", ...register("adminPinHint"), error: Boolean(errors.adminPinHint), helperText: errors.adminPinHint?.message ?? "Optional organizer note for this tournament." }) })] })] }) }), _jsx(Stack, { direction: "row", justifyContent: "flex-end", children: _jsx(Button, { type: "submit", variant: "contained", disabled: submitting, "data-testid": "create-tournament-submit", children: "Save Tournament" }) })] })] }));
}
