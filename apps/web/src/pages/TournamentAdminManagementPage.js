import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Alert, Button, Card, CardContent, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Paper, Stack, TextField, Typography } from "@mui/material";
import Grid from "@mui/material/Grid2";
import { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
export function TournamentAdminManagementPage() {
    const [admins, setAdmins] = useState([]);
    const [tournaments, setTournaments] = useState([]);
    const [error, setError] = useState(null);
    const [createOpen, setCreateOpen] = useState(false);
    const [assignmentTarget, setAssignmentTarget] = useState(null);
    const [passwordResetTarget, setPasswordResetTarget] = useState(null);
    const [createForm, setCreateForm] = useState({
        name: "",
        email: "",
        password: ""
    });
    const [resetPassword, setResetPassword] = useState("");
    const [successMessage, setSuccessMessage] = useState(null);
    const [selectedTournamentIds, setSelectedTournamentIds] = useState([]);
    const load = async () => {
        try {
            const [adminRecords, tournamentList] = await Promise.all([
                api.listTournamentAdmins(),
                api.listTournaments()
            ]);
            setAdmins(adminRecords);
            setTournaments(tournamentList);
            setError(null);
        }
        catch (reason) {
            setError(reason.message);
        }
    };
    useEffect(() => {
        void load();
    }, []);
    const tournamentOptions = useMemo(() => tournaments.map((tournament) => ({ id: tournament.id, name: tournament.name })), [tournaments]);
    const createAdmin = async () => {
        try {
            await api.createTournamentAdmin(createForm);
            setCreateOpen(false);
            setCreateForm({ name: "", email: "", password: "" });
            setSuccessMessage("Tournament admin created.");
            await load();
        }
        catch (reason) {
            setError(reason.message);
        }
    };
    const approveAdmin = async (id) => {
        try {
            await api.approveTournamentAdmin(id);
            setSuccessMessage("Tournament admin approved.");
            await load();
        }
        catch (reason) {
            setError(reason.message);
        }
    };
    const rejectAdmin = async (id) => {
        try {
            await api.rejectTournamentAdmin(id);
            setSuccessMessage("Tournament admin disabled.");
            await load();
        }
        catch (reason) {
            setError(reason.message);
        }
    };
    const saveAssignments = async () => {
        if (!assignmentTarget) {
            return;
        }
        try {
            await api.replaceTournamentAssignments(assignmentTarget.id, selectedTournamentIds);
            setAssignmentTarget(null);
            setSuccessMessage("Tournament assignments updated.");
            await load();
        }
        catch (reason) {
            setError(reason.message);
        }
    };
    const resetAdminPassword = async () => {
        if (!passwordResetTarget || resetPassword.length < 8) {
            return;
        }
        try {
            await api.resetTournamentAdminPassword(passwordResetTarget.id, resetPassword);
            setPasswordResetTarget(null);
            setResetPassword("");
            setSuccessMessage(`Password reset for ${passwordResetTarget.email}.`);
            setError(null);
        }
        catch (reason) {
            setError(reason.message);
        }
    };
    return (_jsxs(Stack, { spacing: 3, children: [_jsxs(Stack, { direction: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", useFlexGap: true, children: [_jsxs(Stack, { spacing: 0.5, children: [_jsx(Typography, { variant: "h4", children: "Tournament Admin Management" }), _jsx(Typography, { color: "text.secondary", children: "Create, approve, assign, and reset tournament admins without horizontal scrolling." })] }), _jsx(Button, { variant: "contained", onClick: () => setCreateOpen(true), children: "New Tournament Admin" })] }), successMessage ? _jsx(Alert, { severity: "success", children: successMessage }) : null, error ? _jsx(Alert, { severity: "error", children: error }) : null, admins.length === 0 ? (_jsx(Alert, { severity: "info", children: "No tournament admins created yet." })) : (_jsx(Grid, { container: true, spacing: 2, children: admins.map((admin) => (_jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(Card, { sx: { height: "100%" }, children: _jsx(CardContent, { children: _jsxs(Stack, { spacing: 2, children: [_jsxs(Stack, { direction: "row", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", useFlexGap: true, children: [_jsxs("div", { children: [_jsx(Typography, { variant: "h6", children: admin.name }), _jsx(Typography, { color: "text.secondary", children: admin.email })] }), _jsx(Chip, { size: "small", label: admin.status, color: admin.status === "ACTIVE"
                                                    ? "success"
                                                    : admin.status === "PENDING"
                                                        ? "warning"
                                                        : "default" })] }), _jsxs(Paper, { variant: "outlined", sx: { p: 1.5 }, children: [_jsx(Typography, { variant: "body2", color: "text.secondary", children: "Assigned Tournaments" }), _jsx(Typography, { sx: { mt: 0.5 }, children: admin.tournaments.map((tournament) => tournament.name).join(", ") || "None" })] }), _jsxs(Stack, { direction: { xs: "column", sm: "row" }, spacing: 1.25, flexWrap: "wrap", useFlexGap: true, children: [admin.status !== "ACTIVE" ? (_jsx(Button, { size: "small", variant: "contained", onClick: () => void approveAdmin(admin.id), children: "Approve" })) : null, _jsx(Button, { size: "small", variant: "outlined", onClick: () => void rejectAdmin(admin.id), children: "Disable" }), _jsx(Button, { size: "small", variant: "outlined", onClick: () => {
                                                    setAssignmentTarget(admin);
                                                    setSelectedTournamentIds(admin.tournamentIds);
                                                }, children: "Assign Tournaments" }), _jsx(Button, { size: "small", variant: "outlined", onClick: () => {
                                                    setPasswordResetTarget(admin);
                                                    setResetPassword("");
                                                }, children: "Reset Password" })] })] }) }) }) }, admin.id))) })), _jsxs(Dialog, { open: createOpen, onClose: () => setCreateOpen(false), fullWidth: true, maxWidth: "sm", children: [_jsx(DialogTitle, { children: "Create Tournament Admin" }), _jsx(DialogContent, { sx: { pt: 2 }, children: _jsxs(Stack, { spacing: 2, children: [_jsx(TextField, { label: "Name", value: createForm.name, onChange: (event) => setCreateForm((current) => ({ ...current, name: event.target.value })) }), _jsx(TextField, { label: "Email", type: "email", value: createForm.email, onChange: (event) => setCreateForm((current) => ({ ...current, email: event.target.value })) }), _jsx(TextField, { label: "Password", type: "password", value: createForm.password, onChange: (event) => setCreateForm((current) => ({ ...current, password: event.target.value })) })] }) }), _jsxs(DialogActions, { children: [_jsx(Button, { onClick: () => setCreateOpen(false), children: "Cancel" }), _jsx(Button, { variant: "contained", onClick: () => void createAdmin(), disabled: !createForm.name || !createForm.email || createForm.password.length < 8, children: "Create" })] })] }), _jsxs(Dialog, { open: Boolean(assignmentTarget), onClose: () => setAssignmentTarget(null), fullWidth: true, maxWidth: "sm", children: [_jsx(DialogTitle, { children: "Assign Tournaments" }), _jsx(DialogContent, { sx: { pt: 2 }, children: _jsx(Stack, { spacing: 1, children: tournamentOptions.map((tournament) => (_jsx(FormControlLabel, { control: _jsx(Checkbox, { checked: selectedTournamentIds.includes(tournament.id), onChange: (event) => setSelectedTournamentIds((current) => event.target.checked
                                        ? [...current, tournament.id]
                                        : current.filter((id) => id !== tournament.id)) }), label: tournament.name }, tournament.id))) }) }), _jsxs(DialogActions, { children: [_jsx(Button, { onClick: () => setAssignmentTarget(null), children: "Cancel" }), _jsx(Button, { variant: "contained", onClick: () => void saveAssignments(), children: "Save Assignments" })] })] }), _jsxs(Dialog, { open: Boolean(passwordResetTarget), onClose: () => setPasswordResetTarget(null), fullWidth: true, maxWidth: "sm", children: [_jsx(DialogTitle, { children: "Reset Tournament Admin Password" }), _jsx(DialogContent, { sx: { pt: 2 }, children: _jsxs(Stack, { spacing: 2, children: [_jsxs(Typography, { color: "text.secondary", children: ["Set a new password for ", passwordResetTarget?.email, "."] }), _jsx(TextField, { label: "New Password", type: "password", value: resetPassword, onChange: (event) => setResetPassword(event.target.value), helperText: "Minimum 8 characters" })] }) }), _jsxs(DialogActions, { children: [_jsx(Button, { onClick: () => setPasswordResetTarget(null), children: "Cancel" }), _jsx(Button, { variant: "contained", onClick: () => void resetAdminPassword(), disabled: resetPassword.length < 8, children: "Save New Password" })] })] })] }));
}
