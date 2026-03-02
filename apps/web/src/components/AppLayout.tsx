import { AppBar, Box, Button, Container, Stack, Toolbar, Typography } from "@mui/material";
import { PropsWithChildren } from "react";
import { Link as RouterLink } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export function AppLayout({ children }: PropsWithChildren) {
  const { user, logout } = useAuth();

  return (
    <Box sx={{ minHeight: "100vh", background: "linear-gradient(180deg, #eff6f1 0%, #f8fbf7 100%)" }}>
      <AppBar position="static" color="transparent" elevation={0}>
        <Toolbar sx={{ gap: 2 }}>
          <Typography variant="h6" sx={{ flexGrow: 1, color: "primary.main", fontWeight: 700 }}>
            Tournament Manager
          </Typography>
          {!user ? (
            <Button component={RouterLink} to="/" color="primary">
              Admin Access
            </Button>
          ) : null}
          {user ? (
            <Button component={RouterLink} to="/tournaments" color="primary">
              Tournaments
            </Button>
          ) : null}
          {user?.role === "PLATFORM_ADMIN" ? (
            <Button component={RouterLink} to="/tournaments/new" variant="contained">
              Create Tournament
            </Button>
          ) : null}
          {user ? (
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography color="primary.main">{user.name}</Typography>
              <Button onClick={() => void logout()} color="primary">
                Logout
              </Button>
            </Stack>
          ) : null}
        </Toolbar>
      </AppBar>
      <Container sx={{ py: 4 }}>{children}</Container>
    </Box>
  );
}
