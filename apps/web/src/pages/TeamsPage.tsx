import {
  Alert,
  Button,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography
} from "@mui/material";
import Grid from "@mui/material/Grid2";
import { useEffect, useState } from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import { api } from "../api/client";
import { Team, Tournament } from "../types";

export function TeamsPage() {
  const { id = "" } = useParams();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [teamName, setTeamName] = useState("");
  const [firstPlayerId, setFirstPlayerId] = useState("");
  const [secondPlayerId, setSecondPlayerId] = useState("");

  const assignedPlayerIds = new Set(
    (tournament?.teams ?? [])
      .filter((team) => team.id !== editingTeamId)
      .flatMap((team) => (team.players ?? []).map((entry) => entry.player.id))
  );
  const availablePlayers = (tournament?.players ?? []).filter((player) => !assignedPlayerIds.has(player.id));
  const canCreateNewTeam = editingTeamId !== null || availablePlayers.length >= 2;

  const load = async () => {
    try {
      setTournament(await api.getTournament(id));
      setError(null);
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  const startEditing = (team: Team) => {
    setEditingTeamId(team.id);
    setTeamName(team.name);
    setFirstPlayerId(team.players?.[0]?.player.id ?? "");
    setSecondPlayerId(team.players?.[1]?.player.id ?? "");
  };

  const cancelEditing = () => {
    setEditingTeamId(null);
    setTeamName("");
    setFirstPlayerId("");
    setSecondPlayerId("");
  };

  const createTeam = async () => {
    if (!teamName.trim()) {
      setError("Team name is required.");
      return;
    }

    if (!firstPlayerId || !secondPlayerId) {
      setError("Select two players for the team.");
      return;
    }

    if (firstPlayerId === secondPlayerId) {
      setError("A doubles team must have two different players.");
      return;
    }

    try {
      if (editingTeamId) {
        await api.updateTeam(editingTeamId, {
          name: teamName.trim(),
          playerIds: [firstPlayerId, secondPlayerId]
        });
      } else {
        await api.addTeam(id, {
          name: teamName.trim(),
          playerIds: [firstPlayerId, secondPlayerId]
        });
      }
      cancelEditing();
      await load();
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  if (!tournament) {
    return <Typography>Loading teams...</Typography>;
  }

  if (tournament.format !== "ROUND_ROBIN_DOUBLES") {
    return (
      <Stack spacing={3}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="h4">Teams</Typography>
          <Button component={RouterLink} to={`/tournaments/${id}`} variant="outlined">
            Back to Tournament
          </Button>
        </Stack>
        <Alert severity="info">
          Teams are only used for round robin doubles tournaments. Register players first, then switch the
          tournament format to doubles if needed.
        </Alert>
      </Stack>
    );
  }

  return (
    <Stack spacing={3}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography variant="h4">Doubles Teams</Typography>
        <Button component={RouterLink} to={`/tournaments/${id}`} variant="outlined">
          Back to Tournament
        </Button>
      </Stack>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Alert severity="info">
        Register individual players first. Then create fixed pairs here. Fixture generation for doubles will
        use these teams, not single players.
      </Alert>
      {!editingTeamId && (tournament.players ?? []).length === 0 ? (
        <Alert severity="warning">Add players before adding a team.</Alert>
      ) : null}
      {!editingTeamId && (tournament.players ?? []).length > 0 && availablePlayers.length < 2 ? (
        <Alert severity="warning">All available players are already assigned. Edit an existing team to make changes.</Alert>
      ) : null}
      <Paper sx={{ p: 3 }}>
        <Stack spacing={2}>
          <TextField
            fullWidth
            label="Team Name"
            value={teamName}
            onChange={(event) => setTeamName(event.target.value)}
            placeholder="Example: Arjun / Vikram"
            disabled={!canCreateNewTeam}
          />
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                select
                fullWidth
                label="Player 1"
                value={firstPlayerId}
                onChange={(event) => setFirstPlayerId(event.target.value)}
                disabled={!canCreateNewTeam}
              >
                {(tournament.players ?? []).map((player) => (
                  <MenuItem
                    key={player.id}
                    value={player.id}
                    disabled={
                      (secondPlayerId !== "" && secondPlayerId === player.id) ||
                      assignedPlayerIds.has(player.id)
                    }
                  >
                    {player.name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                select
                fullWidth
                label="Player 2"
                value={secondPlayerId}
                onChange={(event) => setSecondPlayerId(event.target.value)}
                disabled={!canCreateNewTeam}
              >
                {(tournament.players ?? []).map((player) => (
                  <MenuItem
                    key={player.id}
                    value={player.id}
                    disabled={
                      (firstPlayerId !== "" && firstPlayerId === player.id) ||
                      assignedPlayerIds.has(player.id)
                    }
                  >
                    {player.name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
          </Grid>
          <Stack direction="row" justifyContent="flex-end">
            <Button variant="contained" onClick={createTeam} disabled={!canCreateNewTeam}>
              {editingTeamId ? "Save Team" : "Create Team"}
            </Button>
            {editingTeamId ? (
              <Button variant="text" onClick={cancelEditing} sx={{ ml: 1 }}>
                Cancel
              </Button>
            ) : null}
          </Stack>
        </Stack>
      </Paper>
      <Stack spacing={1}>
        {(tournament.teams ?? []).map((team) => (
          <Paper key={team.id} sx={{ p: 2 }}>
            <Typography>{team.name}</Typography>
            <Typography color="text.secondary">
              {(team.players ?? []).map((entry) => entry.player.name).join(" / ") || "No players assigned"}
            </Typography>
            <Button size="small" sx={{ mt: 1 }} onClick={() => startEditing(team)}>
              Edit
            </Button>
          </Paper>
        ))}
        {(!tournament.teams || tournament.teams.length === 0) ? (
          <Paper sx={{ p: 2 }}>
            <Typography color="text.secondary">No doubles teams created yet.</Typography>
          </Paper>
        ) : null}
      </Stack>
    </Stack>
  );
}
