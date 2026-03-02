import { Alert, Snackbar, Stack } from "@mui/material";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { TournamentFormValues, TournamentFormWizard } from "../components/TournamentFormWizard";

export function CreateTournamentPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (values: TournamentFormValues) => {
    setSubmitting(true);
    setError(null);

    try {
      const tournament = await api.createTournament({
        name: values.name,
        managerName: values.managerName,
        location: values.location,
        startDate: new Date(values.startDate).toISOString(),
        endDate: new Date(values.endDate).toISOString(),
        format: values.format,
        scoringRules: {
          pointsPerGame: values.pointsPerGame,
          bestOf: values.bestOf
        },
        courtCount: values.courtCount,
        matchDuration: values.matchDuration,
        sessionMinutes: values.sessionMinutes,
        daysOfWeek: values.daysOfWeek,
        startTime: values.startTime,
        endTime: values.endTime,
        randomSeed: values.randomSeed,
        adminPinHint: values.adminPinHint
      });

      setSuccess("Tournament created.");
      navigate(`/tournaments/${tournament.id}`);
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Stack spacing={2}>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <TournamentFormWizard onSubmit={handleSubmit} submitting={submitting} />
      <Snackbar open={Boolean(success)} autoHideDuration={2500} onClose={() => setSuccess(null)}>
        <Alert severity="success">{success}</Alert>
      </Snackbar>
    </Stack>
  );
}
