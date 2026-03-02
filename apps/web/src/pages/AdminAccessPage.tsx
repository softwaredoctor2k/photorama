import { zodResolver } from "@hookform/resolvers/zod";
import {
  Alert,
  Button,
  Card,
  CardContent,
  Stack,
  TextField,
  Typography
} from "@mui/material";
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

type SetupValues = z.infer<typeof setupSchema>;
type LoginValues = z.infer<typeof loginSchema>;

export function AdminAccessPage() {
  const navigate = useNavigate();
  const location = useLocation() as { state?: { from?: string } };
  const { refreshUser, user } = useAuth();
  const [initialized, setInitialized] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const setupForm = useForm<SetupValues>({
    resolver: zodResolver(setupSchema)
  });
  const loginForm = useForm<LoginValues>({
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
      .catch((reason: Error) => setError(reason.message));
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
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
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
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setSubmitting(false);
    }
  });

  if (initialized == null) {
    return <Typography>Loading admin access...</Typography>;
  }

  return (
    <Stack spacing={3}>
      <Stack spacing={1}>
        <Typography variant="h4">Website Admin Access</Typography>
        <Typography color="text.secondary">
          {initialized
            ? "Sign in with your platform or tournament admin credentials."
            : "Complete the one-time platform admin setup before using the app."}
        </Typography>
      </Stack>
      {error ? <Alert severity="error">{error}</Alert> : null}
      {message ? <Alert severity="success">{message}</Alert> : null}
      <Card>
        <CardContent>
          {!initialized ? (
            <Stack component="form" spacing={2} onSubmit={handleSetup}>
              <Typography variant="h6">Initial Setup</Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField fullWidth label="Name" {...setupForm.register("name")} />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField fullWidth label="Email" type="email" {...setupForm.register("email")} />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField fullWidth label="Password" type="password" {...setupForm.register("password")} />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    label="Confirm Password"
                    type="password"
                    {...setupForm.register("confirmPassword")}
                  />
                </Grid>
                <Grid size={12}>
                  <TextField fullWidth label="Site Admin PIN" type="password" {...setupForm.register("siteAdminPin")} />
                </Grid>
              </Grid>
              <Button variant="contained" type="submit" disabled={submitting}>
                Create Platform Admin
              </Button>
            </Stack>
          ) : (
            <Stack component="form" spacing={2} onSubmit={handleLogin}>
              <Typography variant="h6">Login</Typography>
              <TextField fullWidth label="Email" type="email" {...loginForm.register("email")} />
              <TextField fullWidth label="Password" type="password" {...loginForm.register("password")} />
              <Button variant="contained" type="submit" disabled={submitting}>
                Login
              </Button>
            </Stack>
          )}
        </CardContent>
      </Card>
    </Stack>
  );
}
