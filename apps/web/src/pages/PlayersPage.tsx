import { zodResolver } from "@hookform/resolvers/zod";
import {
  Alert,
  Button,
  Checkbox,
  Chip,
  FormControlLabel,
  Paper,
  Stack,
  TextField,
  Typography
} from "@mui/material";
import Grid from "@mui/material/Grid2";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import { z } from "zod";
import { api } from "../api/client";
import { Player, PlayerStats, Tournament } from "../types";

const playerFormSchema = z.object({
  firstName: z.string().trim().min(2, "First name is required."),
  lastName: z.string().trim().min(1, "Last name is required."),
  age: z.coerce.number().int().min(5, "Age must be at least 5.").max(90, "Age must be 90 or below."),
  isJunior: z.boolean().default(false),
  shareStatsPublic: z.boolean().default(false),
  skillLevel: z.string().trim().min(2, "Skill level is required."),
  phone: z.string().trim().min(7, "Phone number is required."),
  email: z.string().trim().email("Enter a valid email address.")
});

type FormValues = z.infer<typeof playerFormSchema>;

const emptyFormValues: FormValues = {
  firstName: "",
  lastName: "",
  age: undefined as unknown as number,
  isJunior: false,
  shareStatsPublic: false,
  skillLevel: "",
  phone: "",
  email: ""
};

export function PlayersPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [playerStats, setPlayerStats] = useState<PlayerStats[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<FormValues>({
    resolver: zodResolver(playerFormSchema),
    defaultValues: emptyFormValues
  });

  const load = async () => {
    try {
      const [nextTournament, nextStats] = await Promise.all([
        api.getTournament(id),
        api.getPlayerStats(id)
      ]);
      setTournament(nextTournament);
      setPlayerStats(nextStats);
      setError(null);
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  const splitPlayerName = (name: string) => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    return {
      firstName: parts[0] ?? "",
      lastName: parts.slice(1).join(" ") || ""
    };
  };

  const startEditing = (player: Player) => {
    const splitName = splitPlayerName(player.name);
    setEditingPlayerId(player.id);
    reset({
      firstName: splitName.firstName,
      lastName: splitName.lastName,
      age: player.age,
      isJunior: player.isJunior,
      shareStatsPublic: player.shareStatsPublic,
      skillLevel: player.skillLevel,
      phone: player.phone,
      email: player.email ?? ""
    });
    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  const resetFormForNewPlayer = () => {
    setEditingPlayerId(null);
    reset(emptyFormValues);
  };

  const onSubmit = async (values: FormValues) => {
    try {
      const payload = {
        name: `${values.firstName.trim()} ${values.lastName.trim()}`.trim(),
        age: values.age,
        isJunior: values.isJunior,
        shareStatsPublic: values.shareStatsPublic,
        skillLevel: values.skillLevel.trim(),
        phone: values.phone.trim(),
        email: values.email.trim()
      };

      if (editingPlayerId) {
        await api.updatePlayer(editingPlayerId, payload);
      } else {
        await api.addPlayer(id, payload);
      }

      resetFormForNewPlayer();
      await load();
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  const statsByPlayerId = useMemo(
    () => new Map(playerStats.map((entry) => [entry.playerId, entry])),
    [playerStats]
  );

  const orderedPlayers = useMemo(() => {
    const players = [...(tournament?.players ?? [])];
    return players.sort((left, right) => {
      const leftFirstName = splitPlayerName(left.name).firstName.toLowerCase();
      const rightFirstName = splitPlayerName(right.name).firstName.toLowerCase();

      if (leftFirstName !== rightFirstName) {
        return leftFirstName.localeCompare(rightFirstName);
      }

      return left.name.localeCompare(right.name);
    });
  }, [tournament?.players]);

  return (
    <Stack spacing={3}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" useFlexGap>
        <Stack spacing={0.5}>
          <Typography variant="h4">Tournament Players</Typography>
          <Typography color="text.secondary">
            These players belong only to this tournament. Use the global Players page for the shared player directory.
          </Typography>
        </Stack>
        <Button component={RouterLink} to={`/tournaments/${id}`} variant="outlined">
          Back to Tournament
        </Button>
      </Stack>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Grid container spacing={3} alignItems="flex-start">
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 3, position: { md: "sticky" }, top: { md: 96 } }}>
            <Stack spacing={2.5}>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                flexWrap="wrap"
                useFlexGap
              >
                <Typography variant="h6">
                  {editingPlayerId ? "Edit Player Details" : "New Player"}
                </Typography>
                <Button variant="text" onClick={resetFormForNewPlayer}>
                  Add New Player
                </Button>
              </Stack>
              <form onSubmit={handleSubmit(onSubmit)}>
                <Stack spacing={2}>
                  <TextField
                    fullWidth
                    required
                    label="First Name"
                    InputLabelProps={{ shrink: true }}
                    {...register("firstName")}
                    error={Boolean(errors.firstName)}
                    helperText={errors.firstName?.message}
                  />
                  <TextField
                    fullWidth
                    required
                    label="Last Name"
                    InputLabelProps={{ shrink: true }}
                    {...register("lastName")}
                    error={Boolean(errors.lastName)}
                    helperText={errors.lastName?.message}
                  />
                  <TextField
                    fullWidth
                    required
                    label="Age"
                    type="number"
                    InputLabelProps={{ shrink: true }}
                    {...register("age", { valueAsNumber: true })}
                    error={Boolean(errors.age)}
                    helperText={errors.age?.message}
                  />
                  <Controller
                    name="isJunior"
                    control={control}
                    render={({ field }) => (
                      <FormControlLabel
                        control={
                          <Checkbox
                            checked={Boolean(field.value)}
                            onChange={(event) => field.onChange(event.target.checked)}
                          />
                        }
                        label="Kid / Junior Player (Parent Zone enabled)"
                      />
                    )}
                  />
                  <Controller
                    name="shareStatsPublic"
                    control={control}
                    render={({ field }) => (
                      <FormControlLabel
                        control={
                          <Checkbox
                            checked={Boolean(field.value)}
                            onChange={(event) => field.onChange(event.target.checked)}
                          />
                        }
                        label="Share player stats in the global player page"
                      />
                    )}
                  />
                  <TextField
                    fullWidth
                    required
                    label="Skill Level"
                    InputLabelProps={{ shrink: true }}
                    {...register("skillLevel")}
                    error={Boolean(errors.skillLevel)}
                    helperText={errors.skillLevel?.message}
                  />
                  <TextField
                    fullWidth
                    required
                    label="Phone Number"
                    InputLabelProps={{ shrink: true }}
                    {...register("phone")}
                    error={Boolean(errors.phone)}
                    helperText={errors.phone?.message}
                  />
                  <TextField
                    fullWidth
                    required
                    label="Email Address"
                    InputLabelProps={{ shrink: true }}
                    {...register("email")}
                    error={Boolean(errors.email)}
                    helperText={errors.email?.message}
                  />
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                    <Button type="submit" variant="contained" disabled={isSubmitting}>
                      {editingPlayerId ? "Save Player" : "Add Player"}
                    </Button>
                    {editingPlayerId ? (
                      <Button type="button" variant="outlined" onClick={resetFormForNewPlayer}>
                        Clear Form
                      </Button>
                    ) : null}
                  </Stack>
                </Stack>
              </form>
            </Stack>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 8 }}>
          <Stack spacing={2}>
            <Typography variant="h6">
              Existing Players ({tournament?.players?.length ?? 0})
            </Typography>
            {orderedPlayers.length === 0 ? (
              <Alert severity="info">Add players to start building the tournament roster.</Alert>
            ) : (
              orderedPlayers.map((player) => {
                const stats = statsByPlayerId.get(player.id);
                const isEditing = editingPlayerId === player.id;

                return (
                  <Paper
                    key={player.id}
                    sx={{
                      p: 2.5,
                      cursor: "pointer",
                      border: isEditing ? "1px solid" : "1px solid transparent",
                      borderColor: isEditing ? "primary.main" : "divider"
                    }}
                    onClick={() => startEditing(player)}
                  >
                    <Stack spacing={1.5}>
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="flex-start"
                        flexWrap="wrap"
                        useFlexGap
                      >
                        <div>
                          <Typography variant="h6">{player.name}</Typography>
                          <Typography color="text.secondary">
                            {player.skillLevel} · {player.age} years
                          </Typography>
                          <Typography color="text.secondary">{player.phone}</Typography>
                          <Typography color="text.secondary">{player.email}</Typography>
                        </div>
                        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                          {player.isJunior ? <Chip size="small" color="secondary" label="Kid Player" /> : null}
                          {player.shareStatsPublic ? (
                            <Chip size="small" color="success" label="Shared Stats" />
                          ) : null}
                          {isEditing ? <Chip size="small" color="primary" label="Loaded in form" /> : null}
                        </Stack>
                      </Stack>
                      {stats ? (
                        <Stack spacing={1}>
                          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                            <Chip size="small" label={`Points Won ${stats.totalPointsWon}`} />
                            <Chip size="small" label={`Tracked Shots ${stats.totalTrackedShots}`} />
                            <Chip size="small" label={`Serve Mistakes ${stats.serveMistakes}`} />
                          </Stack>
                          <Typography variant="body2" color="text.secondary">
                            Shot Mix: Smash {stats.shotPercentages.smash}% · Drop {stats.shotPercentages.drop}% ·
                            Push {stats.shotPercentages.push}% · Clear {stats.shotPercentages.clear}%
                          </Typography>
                        </Stack>
                      ) : (
                        <Typography variant="body2" color="text.secondary">
                          No live-scoring stats recorded yet.
                        </Typography>
                      )}
                      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={(event) => {
                            event.stopPropagation();
                            startEditing(player);
                          }}
                        >
                          Load Into Form
                        </Button>
                        <Button
                          size="small"
                          variant="contained"
                          onClick={(event) => {
                            event.stopPropagation();
                            navigate(`/tournaments/${id}/players/${player.id}`);
                          }}
                        >
                          View Stats
                        </Button>
                        {player.isJunior ? (
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={(event) => {
                              event.stopPropagation();
                              navigate(`/tournaments/${id}/players/${player.id}/parent-zone`);
                            }}
                          >
                            Parent Zone
                          </Button>
                        ) : null}
                      </Stack>
                    </Stack>
                  </Paper>
                );
              })
            )}
          </Stack>
        </Grid>
      </Grid>
    </Stack>
  );
}
