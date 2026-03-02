import { Alert, Button, Paper, Stack, Typography } from "@mui/material";
import Grid from "@mui/material/Grid2";
import { useMemo, useState } from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import { api } from "../api/client";

export function ShareablesPage() {
  const { id = "" } = useParams();
  const [error, setError] = useState<string | null>(null);
  const kinds = useMemo(() => ["poster", "fixtures", "leaderboard"] as const, []);

  const handleDownload = async (kind: (typeof kinds)[number]) => {
    try {
      const blob = await api.getShareable(id, kind);
      const href = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = href;
      link.download = `${kind}-${id}.png`;
      link.click();
      URL.revokeObjectURL(href);
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  return (
    <Stack spacing={3}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography variant="h4">Shareables</Typography>
        <Button component={RouterLink} to={`/tournaments/${id}`} variant="outlined">
          Back to Tournament
        </Button>
      </Stack>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Grid container spacing={2}>
        {kinds.map((kind) => (
          <Grid key={kind} size={{ xs: 12, md: 4 }}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" textTransform="capitalize">
                {kind}
              </Typography>
              <Typography color="text.secondary" sx={{ mb: 2 }}>
                Download WhatsApp-ready PNG
              </Typography>
              <Button variant="contained" onClick={() => void handleDownload(kind)}>
                Download
              </Button>
            </Paper>
          </Grid>
        ))}
      </Grid>
    </Stack>
  );
}
