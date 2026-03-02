import {
  Alert,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Paper,
  Stack,
  TextField,
  Typography
} from "@mui/material";
import Grid from "@mui/material/Grid2";
import { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import { Tournament, TournamentAdminRecord } from "../types";

export function TournamentAdminManagementPage() {
  const [admins, setAdmins] = useState<TournamentAdminRecord[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [assignmentTarget, setAssignmentTarget] = useState<TournamentAdminRecord | null>(null);
  const [passwordResetTarget, setPasswordResetTarget] = useState<TournamentAdminRecord | null>(null);
  const [createForm, setCreateForm] = useState({
    name: "",
    email: "",
    password: ""
  });
  const [resetPassword, setResetPassword] = useState("");
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [selectedTournamentIds, setSelectedTournamentIds] = useState<string[]>([]);

  const load = async () => {
    try {
      const [adminRecords, tournamentList] = await Promise.all([
        api.listTournamentAdmins(),
        api.listTournaments()
      ]);
      setAdmins(adminRecords);
      setTournaments(tournamentList);
      setError(null);
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const tournamentOptions = useMemo(
    () => tournaments.map((tournament) => ({ id: tournament.id, name: tournament.name })),
    [tournaments]
  );

  const createAdmin = async () => {
    try {
      await api.createTournamentAdmin(createForm);
      setCreateOpen(false);
      setCreateForm({ name: "", email: "", password: "" });
      setSuccessMessage("Tournament admin created.");
      await load();
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  const approveAdmin = async (id: string) => {
    try {
      await api.approveTournamentAdmin(id);
      setSuccessMessage("Tournament admin approved.");
      await load();
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  const rejectAdmin = async (id: string) => {
    try {
      await api.rejectTournamentAdmin(id);
      setSuccessMessage("Tournament admin disabled.");
      await load();
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  const saveAssignments = async () => {
    if (!assignmentTarget) {
      return;
    }

    try {
      await api.replaceTournamentAssignments(assignmentTarget.id, selectedTournamentIds);
      setAssignmentTarget(null);
      setSuccessMessage("Tournament assignments updated.");
      await load();
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  const resetAdminPassword = async () => {
    if (!passwordResetTarget || resetPassword.length < 8) {
      return;
    }

    try {
      await api.resetTournamentAdminPassword(passwordResetTarget.id, resetPassword);
      setPasswordResetTarget(null);
      setResetPassword("");
      setSuccessMessage(`Password reset for ${passwordResetTarget.email}.`);
      setError(null);
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  return (
    <Stack spacing={3}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        useFlexGap
      >
        <Stack spacing={0.5}>
          <Typography variant="h4">Tournament Admin Management</Typography>
          <Typography color="text.secondary">
            Create, approve, assign, and reset tournament admins without horizontal scrolling.
          </Typography>
        </Stack>
        <Button variant="contained" onClick={() => setCreateOpen(true)}>
          New Tournament Admin
        </Button>
      </Stack>
      {successMessage ? <Alert severity="success">{successMessage}</Alert> : null}
      {error ? <Alert severity="error">{error}</Alert> : null}
      {admins.length === 0 ? (
        <Alert severity="info">No tournament admins created yet.</Alert>
      ) : (
        <Grid container spacing={2}>
          {admins.map((admin) => (
            <Grid key={admin.id} size={{ xs: 12, md: 6 }}>
              <Card sx={{ height: "100%" }}>
                <CardContent>
                  <Stack spacing={2}>
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="flex-start"
                      flexWrap="wrap"
                      useFlexGap
                    >
                      <div>
                        <Typography variant="h6">{admin.name}</Typography>
                        <Typography color="text.secondary">{admin.email}</Typography>
                      </div>
                      <Chip
                        size="small"
                        label={admin.status}
                        color={
                          admin.status === "ACTIVE"
                            ? "success"
                            : admin.status === "PENDING"
                              ? "warning"
                              : "default"
                        }
                      />
                    </Stack>
                    <Paper variant="outlined" sx={{ p: 1.5 }}>
                      <Typography variant="body2" color="text.secondary">
                        Assigned Tournaments
                      </Typography>
                      <Typography sx={{ mt: 0.5 }}>
                        {admin.tournaments.map((tournament) => tournament.name).join(", ") || "None"}
                      </Typography>
                    </Paper>
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} flexWrap="wrap" useFlexGap>
                      {admin.status !== "ACTIVE" ? (
                        <Button size="small" variant="contained" onClick={() => void approveAdmin(admin.id)}>
                          Approve
                        </Button>
                      ) : null}
                      <Button size="small" variant="outlined" onClick={() => void rejectAdmin(admin.id)}>
                        Disable
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => {
                          setAssignmentTarget(admin);
                          setSelectedTournamentIds(admin.tournamentIds);
                        }}
                      >
                        Assign Tournaments
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => {
                          setPasswordResetTarget(admin);
                          setResetPassword("");
                        }}
                      >
                        Reset Password
                      </Button>
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Create Tournament Admin</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Stack spacing={2}>
            <TextField
              label="Name"
              value={createForm.name}
              onChange={(event) => setCreateForm((current) => ({ ...current, name: event.target.value }))}
            />
            <TextField
              label="Email"
              type="email"
              value={createForm.email}
              onChange={(event) => setCreateForm((current) => ({ ...current, email: event.target.value }))}
            />
            <TextField
              label="Password"
              type="password"
              value={createForm.password}
              onChange={(event) => setCreateForm((current) => ({ ...current, password: event.target.value }))}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={() => void createAdmin()}
            disabled={!createForm.name || !createForm.email || createForm.password.length < 8}
          >
            Create
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(assignmentTarget)} onClose={() => setAssignmentTarget(null)} fullWidth maxWidth="sm">
        <DialogTitle>Assign Tournaments</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Stack spacing={1}>
            {tournamentOptions.map((tournament) => (
              <FormControlLabel
                key={tournament.id}
                control={
                  <Checkbox
                    checked={selectedTournamentIds.includes(tournament.id)}
                    onChange={(event) =>
                      setSelectedTournamentIds((current) =>
                        event.target.checked
                          ? [...current, tournament.id]
                          : current.filter((id) => id !== tournament.id)
                      )
                    }
                  />
                }
                label={tournament.name}
              />
            ))}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAssignmentTarget(null)}>Cancel</Button>
          <Button variant="contained" onClick={() => void saveAssignments()}>
            Save Assignments
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={Boolean(passwordResetTarget)}
        onClose={() => setPasswordResetTarget(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Reset Tournament Admin Password</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Stack spacing={2}>
            <Typography color="text.secondary">
              Set a new password for {passwordResetTarget?.email}.
            </Typography>
            <TextField
              label="New Password"
              type="password"
              value={resetPassword}
              onChange={(event) => setResetPassword(event.target.value)}
              helperText="Minimum 8 characters"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPasswordResetTarget(null)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={() => void resetAdminPassword()}
            disabled={resetPassword.length < 8}
          >
            Save New Password
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
