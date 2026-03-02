import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Button, Paper, Stack, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
export function InstallPage() {
    return (_jsxs(Stack, { spacing: 3, children: [_jsxs(Stack, { spacing: 0.5, children: [_jsx(Typography, { variant: "h4", children: "Install RallyManager" }), _jsx(Typography, { color: "text.secondary", children: "Add this app to your home screen for quick tournament access." })] }), _jsx(Paper, { sx: { p: 3 }, children: _jsxs(Stack, { spacing: 1.5, children: [_jsx(Typography, { variant: "h6", children: "iPhone" }), _jsx(Typography, { color: "text.secondary", children: "Open this app in Safari, tap Share, then choose Add to Home Screen." })] }) }), _jsx(Button, { component: RouterLink, to: "/", variant: "outlined", children: "Back" })] }));
}
