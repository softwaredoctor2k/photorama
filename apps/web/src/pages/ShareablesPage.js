import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Alert, Button, Paper, Stack, Typography } from "@mui/material";
import Grid from "@mui/material/Grid2";
import { useMemo, useState } from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import { api } from "../api/client";
export function ShareablesPage() {
    const { id = "" } = useParams();
    const [error, setError] = useState(null);
    const kinds = useMemo(() => ["poster", "fixtures", "leaderboard"], []);
    const handleDownload = async (kind) => {
        try {
            const blob = await api.getShareable(id, kind);
            const href = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = href;
            link.download = `${kind}-${id}.png`;
            link.click();
            URL.revokeObjectURL(href);
        }
        catch (reason) {
            setError(reason.message);
        }
    };
    return (_jsxs(Stack, { spacing: 3, children: [_jsxs(Stack, { direction: "row", justifyContent: "space-between", alignItems: "center", children: [_jsx(Typography, { variant: "h4", children: "Shareables" }), _jsx(Button, { component: RouterLink, to: `/tournaments/${id}`, variant: "outlined", children: "Back to Tournament" })] }), error ? _jsx(Alert, { severity: "error", children: error }) : null, _jsx(Grid, { container: true, spacing: 2, children: kinds.map((kind) => (_jsx(Grid, { size: { xs: 12, md: 4 }, children: _jsxs(Paper, { sx: { p: 3 }, children: [_jsx(Typography, { variant: "h6", textTransform: "capitalize", children: kind }), _jsx(Typography, { color: "text.secondary", sx: { mb: 2 }, children: "Download WhatsApp-ready PNG" }), _jsx(Button, { variant: "contained", onClick: () => void handleDownload(kind), children: "Download" })] }) }, kind))) })] }));
}
