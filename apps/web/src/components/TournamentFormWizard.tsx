import { zodResolver } from "@hookform/resolvers/zod";
import {
  Box,
  Button,
  Checkbox,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography
} from "@mui/material";
import Grid from "@mui/material/Grid2";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

const dayOptions = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;
const pointsOptions = [11, 15, 21, 30] as const;
const bestOfOptions = [1, 3, 5] as const;
const courtCountOptions = [1, 2, 3, 4, 5, 6] as const;
const matchDurationOptions = [15, 20, 25, 30, 40, 45, 60] as const;
const sessionMinutesOptions = [60, 90, 120, 180, 240] as const;
const fixtureOrderOptions = [
  { label: "Balanced Draw", value: "balanced-draw" },
  { label: "Club Standard", value: "club-standard" },
  { label: "Weekend Ladder", value: "weekend-ladder" },
  { label: "League Rotation", value: "league-rotation" }
] as const;

const schema = z
  .object({
    name: z.string().min(2),
    managerName: z.string().min(2, "Enter the tournament manager name."),
    location: z.string().min(2),
    startDate: z.string().min(1),
    endDate: z.string().min(1),
    format: z.enum(["ROUND_ROBIN_SINGLES", "ROUND_ROBIN_DOUBLES", "KNOCKOUT_SINGLES"]),
    pointsPerGame: z.coerce.number().int().min(11),
    bestOf: z.coerce.number().int().min(1),
    courtCount: z.coerce.number().int().min(1),
    matchDuration: z.coerce.number().int().min(10),
    sessionMinutes: z.coerce.number().int().min(60),
    daysOfWeek: z.array(z.enum(dayOptions)).min(1, "Select at least one day."),
    startTime: z.string().min(1),
    endTime: z.string().min(1),
    randomSeed: z.string().min(1),
    adminPinHint: z.string().optional()
  })
  .refine((values) => new Date(values.startDate).getTime() < new Date(values.endDate).getTime(), {
    path: ["endDate"],
    message: "End must be after start"
  })
  .refine((values) => values.startTime < values.endTime, {
    path: ["endTime"],
    message: "Window end must be after window start"
  });

export type TournamentFormValues = z.infer<typeof schema>;

type Props = {
  onSubmit: (values: TournamentFormValues) => Promise<void>;
  submitting?: boolean;
};

export const tournamentFormSchema = schema;

export function TournamentFormWizard({ onSubmit, submitting }: Props) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors }
  } = useForm<TournamentFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      format: "ROUND_ROBIN_SINGLES",
      pointsPerGame: 21,
      bestOf: 3,
      courtCount: 2,
      matchDuration: 20,
      sessionMinutes: 60,
      daysOfWeek: ["SAT"],
      startTime: "09:00",
      endTime: "10:00",
      randomSeed: "balanced-draw",
      managerName: "",
      adminPinHint: ""
    }
  });

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Create Tournament
      </Typography>
      <Box
        component="form"
        onSubmit={handleSubmit(onSubmit)}
        sx={{ display: "flex", flexDirection: "column", gap: 3 }}
      >
        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Stack spacing={2}>
            <Typography variant="h6">Tournament Basics</Typography>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Tournament Name"
                  {...register("name")}
                  error={Boolean(errors.name)}
                  helperText={errors.name?.message}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Tournament Manager Name"
                  {...register("managerName")}
                  error={Boolean(errors.managerName)}
                  helperText={
                    errors.managerName?.message ?? "Name of the organizer running this tournament."
                  }
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Location"
                  {...register("location")}
                  error={Boolean(errors.location)}
                  helperText={errors.location?.message}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  type="datetime-local"
                  label="Start"
                  InputLabelProps={{ shrink: true }}
                  {...register("startDate")}
                  error={Boolean(errors.startDate)}
                  helperText={errors.startDate?.message}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  type="datetime-local"
                  label="End"
                  InputLabelProps={{ shrink: true }}
                  {...register("endDate")}
                  error={Boolean(errors.endDate)}
                  helperText={errors.endDate?.message}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  select
                  fullWidth
                  label="Format"
                  defaultValue="ROUND_ROBIN_SINGLES"
                  {...register("format")}
                  error={Boolean(errors.format)}
                  helperText={errors.format?.message}
                >
                  <MenuItem value="ROUND_ROBIN_SINGLES">Round Robin Singles</MenuItem>
                  <MenuItem value="ROUND_ROBIN_DOUBLES">Round Robin Doubles</MenuItem>
                  <MenuItem value="KNOCKOUT_SINGLES">Knockout Singles</MenuItem>
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  select
                  fullWidth
                  label="Fixture Order Key"
                  defaultValue="balanced-draw"
                  {...register("randomSeed")}
                  error={Boolean(errors.randomSeed)}
                  helperText="Choose how fixture order should repeat when you regenerate."
                >
                  {fixtureOrderOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
            </Grid>
          </Stack>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Stack spacing={2}>
            <Typography variant="h6">Format Rules</Typography>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <TextField
                  select
                  fullWidth
                  label="Points Per Game"
                  defaultValue={21}
                  {...register("pointsPerGame")}
                  error={Boolean(errors.pointsPerGame)}
                  helperText={errors.pointsPerGame?.message}
                >
                  {pointsOptions.map((value) => (
                    <MenuItem key={value} value={value}>
                      {value}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <TextField
                  select
                  fullWidth
                  label="Best Of"
                  defaultValue={3}
                  {...register("bestOf")}
                  error={Boolean(errors.bestOf)}
                  helperText={errors.bestOf?.message}
                >
                  {bestOfOptions.map((value) => (
                    <MenuItem key={value} value={value}>
                      {value}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <TextField
                  select
                  fullWidth
                  label="Courts"
                  defaultValue={2}
                  {...register("courtCount")}
                  error={Boolean(errors.courtCount)}
                  helperText={errors.courtCount?.message}
                >
                  {courtCountOptions.map((value) => (
                    <MenuItem key={value} value={value}>
                      {value}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <TextField
                  select
                  fullWidth
                  label="Match Duration (Minutes)"
                  defaultValue={20}
                  {...register("matchDuration")}
                  error={Boolean(errors.matchDuration)}
                  helperText={errors.matchDuration?.message}
                >
                  {matchDurationOptions.map((value) => (
                    <MenuItem key={value} value={value}>
                      {value}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
            </Grid>
          </Stack>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Stack spacing={2}>
            <Typography variant="h6">Schedule</Typography>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  select
                  fullWidth
                  label="Session Length"
                  defaultValue={60}
                  {...register("sessionMinutes")}
                  error={Boolean(errors.sessionMinutes)}
                  helperText={errors.sessionMinutes?.message}
                >
                  {sessionMinutesOptions.map((value) => (
                    <MenuItem key={value} value={value}>
                      {value} minutes
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  fullWidth
                  type="time"
                  label="Window Start"
                  InputLabelProps={{ shrink: true }}
                  {...register("startTime")}
                  error={Boolean(errors.startTime)}
                  helperText={errors.startTime?.message}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  fullWidth
                  type="time"
                  label="Window End"
                  InputLabelProps={{ shrink: true }}
                  {...register("endTime")}
                  error={Boolean(errors.endTime)}
                  helperText={errors.endTime?.message}
                />
              </Grid>
              <Grid size={12}>
                <Controller
                  name="daysOfWeek"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      select
                      fullWidth
                      label="Tournament Days"
                      value={field.value}
                      onChange={(event) => {
                        const value = event.target.value;
                        field.onChange(typeof value === "string" ? value.split(",") : value);
                      }}
                      error={Boolean(errors.daysOfWeek)}
                      helperText={errors.daysOfWeek?.message ?? "Select one or more days."}
                      SelectProps={{
                        multiple: true,
                        renderValue: (selected) => (selected as string[]).join(", ")
                      }}
                    >
                      {dayOptions.map((day) => (
                        <MenuItem key={day} value={day}>
                          <Checkbox checked={field.value.includes(day)} />
                          {day}
                        </MenuItem>
                      ))}
                    </TextField>
                  )}
                />
              </Grid>
              <Grid size={12}>
                <TextField
                  fullWidth
                  label="Admin Note"
                  {...register("adminPinHint")}
                  error={Boolean(errors.adminPinHint)}
                  helperText={errors.adminPinHint?.message ?? "Optional organizer note for this tournament."}
                />
              </Grid>
            </Grid>
          </Stack>
        </Paper>

        <Stack direction="row" justifyContent="flex-end">
          <Button
            type="submit"
            variant="contained"
            disabled={submitting}
            data-testid="create-tournament-submit"
          >
            Save Tournament
          </Button>
        </Stack>
      </Box>
    </Paper>
  );
}
