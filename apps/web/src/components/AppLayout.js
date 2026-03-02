import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AppBar, Box, Button, Container, Stack, Toolbar, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
export function AppLayout({ children }) {
    const { user, logout } = useAuth();
    return (_jsxs(Box, { sx: { minHeight: "100vh", background: "linear-gradient(180deg, #eff6f1 0%, #f8fbf7 100%)" }, children: [_jsx(AppBar, { position: "static", color: "transparent", elevation: 0, children: _jsxs(Toolbar, { sx: { gap: 2 }, children: [_jsx(Typography, { variant: "h6", sx: { flexGrow: 1, color: "primary.main", fontWeight: 700 }, children: "Tournament Manager" }), !user ? (_jsx(Button, { component: RouterLink, to: "/", color: "primary", children: "Admin Access" })) : null, user ? (_jsx(Button, { component: RouterLink, to: "/tournaments", color: "primary", children: "Tournaments" })) : null, user?.role === "PLATFORM_ADMIN" ? (_jsx(Button, { component: RouterLink, to: "/tournaments/new", variant: "contained", children: "Create Tournament" })) : null, user ? (_jsxs(Stack, { direction: "row", spacing: 1, alignItems: "center", children: [_jsx(Typography, { color: "primary.main", children: user.name }), _jsx(Button, { onClick: () => void logout(), color: "primary", children: "Logout" })] })) : null] }) }), _jsx(Container, { sx: { py: 4 }, children: children })] }));
}
