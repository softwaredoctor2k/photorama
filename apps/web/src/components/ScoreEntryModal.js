import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Switch, TextField, Typography } from "@mui/material";
import { useEffect, useState } from "react";
export function ScoreEntryModal({ open, match, defaultOverrideLock = false, onClose, onSave }) {
    const [homeScore, setHomeScore] = useState(0);
    const [awayScore, setAwayScore] = useState(0);
    const [confirm, setConfirm] = useState(true);
    const [overrideLock, setOverrideLock] = useState(false);
    useEffect(() => {
        setHomeScore(match?.homeScore ?? 0);
        setAwayScore(match?.awayScore ?? 0);
        setOverrideLock(defaultOverrideLock || match?.status === "LOCKED");
    }, [defaultOverrideLock, match]);
    return (_jsxs(Dialog, { open: open, onClose: onClose, fullWidth: true, maxWidth: "sm", children: [_jsx(DialogTitle, { children: match?.status === "LOCKED" ? "Unlock and Edit Score" : "Enter Score" }), _jsx(DialogContent, { sx: { pt: 2 }, children: _jsxs(Stack, { spacing: 2, children: [_jsx(TextField, { label: "Home Score", type: "number", value: homeScore, onChange: (event) => setHomeScore(Number(event.target.value)), inputProps: { "data-testid": "home-score-input" } }), _jsx(TextField, { label: "Away Score", type: "number", value: awayScore, onChange: (event) => setAwayScore(Number(event.target.value)), inputProps: { "data-testid": "away-score-input" } }), _jsxs(Stack, { direction: "row", alignItems: "center", justifyContent: "space-between", children: [_jsx(Typography, { children: "Lock after confirm" }), _jsx(Switch, { checked: confirm, onChange: (event) => setConfirm(event.target.checked) })] }), _jsxs(Stack, { direction: "row", alignItems: "center", justifyContent: "space-between", children: [_jsx(Typography, { children: "Unlock locked score" }), _jsx(Switch, { checked: overrideLock, onChange: (event) => setOverrideLock(event.target.checked) })] })] }) }), _jsxs(DialogActions, { children: [_jsx(Button, { onClick: onClose, children: "Cancel" }), _jsx(Button, { variant: "contained", onClick: () => onSave({ homeScore, awayScore, confirm, overrideLock }), "data-testid": "save-score-submit", children: "Save Score" })] })] }));
}
