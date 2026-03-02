import { Button, Paper, Stack, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";

export function InstallPage() {
  return (
    <Stack spacing={3}>
      <Stack spacing={0.5}>
        <Typography variant="h4">Install RallyManager</Typography>
        <Typography color="text.secondary">
          Add this app to your home screen for quick tournament access.
        </Typography>
      </Stack>
      <Paper sx={{ p: 3 }}>
        <Stack spacing={1.5}>
          <Typography variant="h6">iPhone</Typography>
          <Typography color="text.secondary">
            Open this app in Safari, tap Share, then choose Add to Home Screen.
          </Typography>
        </Stack>
      </Paper>
      <Button component={RouterLink} to="/" variant="outlined">
        Back
      </Button>
    </Stack>
  );
}
