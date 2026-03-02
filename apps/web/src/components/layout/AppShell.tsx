import { AppBar, Box, Button, Container, Stack, Toolbar, Typography } from "@mui/material";
import SportsTennisIcon from "@mui/icons-material/SportsTennis";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import { PropsWithChildren, ReactNode } from "react";
import { Link as RouterLink } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";

type AppShellProps = PropsWithChildren<{
  actions?: ReactNode;
}>;

const shuttlecockPattern =
  'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27120%27 height=%27120%27 viewBox=%270 0 120 120%27%3E%3Cg fill=%27none%27 stroke=%27rgba(255,255,255,0.14)%27 stroke-width=%272%27 stroke-linecap=%27round%27%3E%3Cpath d=%27M60 34 L44 14%27/%3E%3Cpath d=%27M60 34 L60 8%27/%3E%3Cpath d=%27M60 34 L76 14%27/%3E%3Cpath d=%27M60 34 L90 22%27/%3E%3Cpath d=%27M60 34 L30 22%27/%3E%3Cellipse cx=%2760%27 cy=%2750%27 rx=%2714%27 ry=%2718%27/%3E%3C/g%3E%3C/svg%3E")';

export function AppShell({ children, actions }: AppShellProps) {
  const { user, logout } = useAuth();

  return (
    <Box
      sx={{
        minHeight: "100vh",
        position: "relative",
        overflow: "hidden",
        background:
          "radial-gradient(circle at top right, rgba(41,240,192,0.08), transparent 30%), linear-gradient(180deg, #0B0F14 0%, #101826 100%)"
      }}
    >
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          opacity: 0.08,
          backgroundImage: `${shuttlecockPattern}, ${shuttlecockPattern}`,
          backgroundRepeat: "no-repeat, no-repeat",
          backgroundPosition: "top 18px left 12px, bottom 20px right 12px",
          backgroundSize: "52px 52px, 52px 52px",
          maskImage: "linear-gradient(180deg, rgba(0,0,0,0.6), #000 20%, #000 80%, rgba(0,0,0,0.4))"
        }}
      />
      <AppBar position="sticky">
        <Toolbar
          sx={{
            position: "relative",
            zIndex: 1,
            px: { xs: 2, md: 3 },
            py: 1.5,
            gap: 1.5,
            minHeight: "72px"
          }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ flexGrow: 1, minWidth: 0 }}>
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: 2,
                display: "grid",
                placeItems: "center",
                backgroundColor: "primary.main",
                color: "primary.contrastText",
                boxShadow: "0 10px 24px rgba(41, 240, 192, 0.22)"
              }}
            >
              <SportsTennisIcon fontSize="small" />
            </Box>
            <Stack spacing={0} sx={{ minWidth: 0 }}>
              <Typography
                variant="h6"
                sx={{
                  color: "text.primary",
                  fontWeight: 800,
                  letterSpacing: "-0.02em",
                  lineHeight: 1.1
                }}
              >
                Badminton Tournament Manager
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 0.5,
                  color: "text.secondary"
                }}
              >
                <EmojiEventsIcon sx={{ fontSize: 14 }} />
                BTM Pro Version 1.0
              </Typography>
            </Stack>
          </Stack>

          {!user ? (
            <Button component={RouterLink} to="/" variant="text" color="inherit">
              Admin Access
            </Button>
          ) : null}

          {user ? (
            <Button component={RouterLink} to="/tournaments" variant="contained">
              Tournaments
            </Button>
          ) : null}

          {user ? (
            <Button component={RouterLink} to="/players" variant="outlined">
              Players
            </Button>
          ) : null}

          {user?.role === "PLATFORM_ADMIN" ? (
            <Button component={RouterLink} to="/tournaments/new" variant="outlined">
              Create Tournament
            </Button>
          ) : null}

          {actions}

          {user ? (
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography color="text.secondary" sx={{ display: { xs: "none", md: "block" } }}>
                Welcome {user.name}, Tournament Manager
              </Typography>
              <Button onClick={() => void logout()} variant="outlined">
                Logout
              </Button>
            </Stack>
          ) : null}
        </Toolbar>
      </AppBar>

      <Container
        maxWidth="md"
        sx={{
          position: "relative",
          zIndex: 1,
          py: { xs: 2, md: 5 },
          px: { xs: 2, md: 3 }
        }}
      >
        {children}
      </Container>
    </Box>
  );
}
