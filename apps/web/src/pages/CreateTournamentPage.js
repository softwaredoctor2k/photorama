import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Alert, Snackbar, Stack } from "@mui/material";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { TournamentFormWizard } from "../components/TournamentFormWizard";
export function CreateTournamentPage() {
    const navigate = useNavigate();
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const handleSubmit = async (values) => {
        setSubmitting(true);
        setError(null);
        try {
            const tournament = await api.createTournament({
                name: values.name,
                managerName: values.managerName,
                location: values.location,
                startDate: new Date(values.startDate).toISOString(),
                endDate: new Date(values.endDate).toISOString(),
                format: values.format,
                scoringRules: {
                    pointsPerGame: values.pointsPerGame,
                    bestOf: values.bestOf
                },
                courtCount: values.courtCount,
                matchDuration: values.matchDuration,
                sessionMinutes: values.sessionMinutes,
                daysOfWeek: values.daysOfWeek,
                startTime: values.startTime,
                endTime: values.endTime,
                randomSeed: values.randomSeed,
                adminPinHint: values.adminPinHint
            });
            setSuccess("Tournament created.");
            navigate(`/tournaments/${tournament.id}`);
        }
        catch (reason) {
            setError(reason.message);
        }
        finally {
            setSubmitting(false);
        }
    };
    return (_jsxs(Stack, { spacing: 2, children: [error ? _jsx(Alert, { severity: "error", children: error }) : null, _jsx(TournamentFormWizard, { onSubmit: handleSubmit, submitting: submitting }), _jsx(Snackbar, { open: Boolean(success), autoHideDuration: 2500, onClose: () => setSuccess(null), children: _jsx(Alert, { severity: "success", children: success }) })] }));
}
