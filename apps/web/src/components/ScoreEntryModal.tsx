import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Switch,
  TextField,
  Typography
} from "@mui/material";
import { useEffect, useState } from "react";
import { Match } from "../types";

type Props = {
  open: boolean;
  match: Match | null;
  defaultOverrideLock?: boolean;
  onClose: () => void;
  onSave: (payload: { homeScore: number; awayScore: number; confirm: boolean; overrideLock: boolean }) => Promise<void>;
};

export function ScoreEntryModal({ open, match, defaultOverrideLock = false, onClose, onSave }: Props) {
  const [homeScore, setHomeScore] = useState(0);
  const [awayScore, setAwayScore] = useState(0);
  const [confirm, setConfirm] = useState(true);
  const [overrideLock, setOverrideLock] = useState(false);

  useEffect(() => {
    setHomeScore(match?.homeScore ?? 0);
    setAwayScore(match?.awayScore ?? 0);
    setOverrideLock(defaultOverrideLock || match?.status === "LOCKED");
  }, [defaultOverrideLock, match]);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{match?.status === "LOCKED" ? "Unlock and Edit Score" : "Enter Score"}</DialogTitle>
      <DialogContent sx={{ pt: 2 }}>
        <Stack spacing={2}>
          <TextField
            label="Home Score"
            type="number"
            value={homeScore}
            onChange={(event) => setHomeScore(Number(event.target.value))}
            inputProps={{ "data-testid": "home-score-input" }}
          />
          <TextField
            label="Away Score"
            type="number"
            value={awayScore}
            onChange={(event) => setAwayScore(Number(event.target.value))}
            inputProps={{ "data-testid": "away-score-input" }}
          />
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography>Lock after confirm</Typography>
            <Switch checked={confirm} onChange={(event) => setConfirm(event.target.checked)} />
          </Stack>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography>Unlock locked score</Typography>
            <Switch checked={overrideLock} onChange={(event) => setOverrideLock(event.target.checked)} />
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          onClick={() => onSave({ homeScore, awayScore, confirm, overrideLock })}
          data-testid="save-score-submit"
        >
          Save Score
        </Button>
      </DialogActions>
    </Dialog>
  );
}
