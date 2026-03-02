import { jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { CircularProgress, Stack } from "@mui/material";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";
export function RequireAuth({ children, role }) {
    const { loading, user } = useAuth();
    const location = useLocation();
    if (loading) {
        return (_jsx(Stack, { alignItems: "center", sx: { py: 8 }, children: _jsx(CircularProgress, {}) }));
    }
    if (!user) {
        return _jsx(Navigate, { to: "/", replace: true, state: { from: location.pathname } });
    }
    if (role && user.role !== role) {
        return _jsx(Navigate, { to: "/tournaments", replace: true });
    }
    return _jsx(_Fragment, { children: children });
}
