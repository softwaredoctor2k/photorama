import { Alert, Button, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import { api } from "../api/client";
import { StandingRow, Tournament } from "../types";

export function StandingsPage() {
  const { id = "" } = useParams();
  const [rows, setRows] = useState<StandingRow[]>([]);
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.getTournament(id), api.getStandings(id)])
      .then(([nextTournament, nextRows]) => {
        setTournament(nextTournament);
        setRows(nextRows);
        setError(null);
      })
      .catch((reason: Error) => setError(reason.message));
  }, [id]);

  return (
    <Stack spacing={3}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Stack spacing={0.5}>
          <Typography variant="h4">
            {tournament?.name ? `${tournament.name} Standings` : "Standings"}
          </Typography>
          {tournament ? (
            <Typography color="text.secondary">
              {tournament.format === "ROUND_ROBIN_DOUBLES"
                ? "Tournament standings by doubles team"
                : "Tournament standings by player"}
            </Typography>
          ) : null}
        </Stack>
        <Button component={RouterLink} to={`/tournaments/${id}`} variant="outlined">
          Back to Tournament
        </Button>
      </Stack>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Paper>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>
                {tournament?.format === "ROUND_ROBIN_DOUBLES" ? "Team" : "Player"}
              </TableCell>
              <TableCell>Played</TableCell>
              <TableCell>Wins</TableCell>
              <TableCell>Losses</TableCell>
              <TableCell>Point Diff</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.participantId}>
                <TableCell>{row.name}</TableCell>
                <TableCell>{row.played}</TableCell>
                <TableCell>{row.wins}</TableCell>
                <TableCell>{row.losses}</TableCell>
                <TableCell>{row.pointDifference}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
    </Stack>
  );
}
