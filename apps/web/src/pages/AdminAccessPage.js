import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, Button, Card, CardContent, Stack, TextField, Typography } from "@mui/material";
import Grid from "@mui/material/Grid2";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";
const setupSchema = z
    .object({
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(8),
    confirmPassword: z.string().min(8),
    siteAdminPin: z.string().min(4)
})
    .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords must match"
});
const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1)
});
export function AdminAccessPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const { refreshUser, user } = useAuth();
    const [initialized, setInitialized] = useState(null);
    const [error, setError] = useState(null);
    const [message, setMessage] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const setupForm = useForm({
        resolver: zodResolver(setupSchema)
    });
    const loginForm = useForm({
        resolver: zodResolver(loginSchema)
    });
    useEffect(() => {
        if (user) {
            navigate("/tournaments", { replace: true });
            return;
        }
        api
            .getBootstrapStatus()
            .then((response) => setInitialized(response.platformAdminInitialized))
            .catch((reason) => setError(reason.message));
    }, [navigate, user]);
    const redirectAfterAuth = () => {
        const target = location.state?.from ?? "/tournaments";
        navigate(target, { replace: true });
    };
    const handleSetup = setupForm.handleSubmit(async (values) => {
        setSubmitting(true);
        setError(null);
        setMessage(null);
        try {
            await api.bootstrapRegister({
                name: values.name,
                email: values.email,
                password: values.password,
                siteAdminPin: values.siteAdminPin
            });
            await refreshUser();
            setInitialized(true);
            setMessage("Platform admin created successfully.");
            redirectAfterAuth();
        }
        catch (reason) {
            setError(reason.message);
        }
        finally {
            setSubmitting(false);
        }
    });
    const handleLogin = loginForm.handleSubmit(async (values) => {
        setSubmitting(true);
        setError(null);
        setMessage(null);
        try {
            await api.login(values);
            await refreshUser();
            setMessage("Login successful.");
            redirectAfterAuth();
        }
        catch (reason) {
            setError(reason.message);
        }
        finally {
            setSubmitting(false);
        }
    });
    if (initialized == null) {
        return _jsx(Typography, { children: "Loading admin access..." });
    }
    return (_jsxs(Stack, { spacing: 3, children: [_jsxs(Stack, { spacing: 1, children: [_jsx(Typography, { variant: "h4", children: "Website Admin Access" }), _jsx(Typography, { color: "text.secondary", children: initialized
                            ? "Sign in with your platform or tournament admin credentials."
                            : "Complete the one-time platform admin setup before using the app." })] }), error ? _jsx(Alert, { severity: "error", children: error }) : null, message ? _jsx(Alert, { severity: "success", children: message }) : null, _jsx(Card, { children: _jsx(CardContent, { children: !initialized ? (_jsxs(Stack, { component: "form", spacing: 2, onSubmit: handleSetup, children: [_jsx(Typography, { variant: "h6", children: "Initial Setup" }), _jsxs(Grid, { container: true, spacing: 2, children: [_jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(TextField, { fullWidth: true, label: "Name", ...setupForm.register("name") }) }), _jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(TextField, { fullWidth: true, label: "Email", type: "email", ...setupForm.register("email") }) }), _jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(TextField, { fullWidth: true, label: "Password", type: "password", ...setupForm.register("password") }) }), _jsx(Grid, { size: { xs: 12, md: 6 }, children: _jsx(TextField, { fullWidth: true, label: "Confirm Password", type: "password", ...setupForm.register("confirmPassword") }) }), _jsx(Grid, { size: 12, children: _jsx(TextField, { fullWidth: true, label: "Site Admin PIN", type: "password", ...setupForm.register("siteAdminPin") }) })] }), _jsx(Button, { variant: "contained", type: "submit", disabled: submitting, children: "Create Platform Admin" })] })) : (_jsxs(Stack, { component: "form", spacing: 2, onSubmit: handleLogin, children: [_jsx(Typography, { variant: "h6", children: "Login" }), _jsx(TextField, { fullWidth: true, label: "Email", type: "email", ...loginForm.register("email") }), _jsx(TextField, { fullWidth: true, label: "Password", type: "password", ...loginForm.register("password") }), _jsx(Button, { variant: "contained", type: "submit", disabled: submitting, children: "Login" })] })) }) })] }));
}
