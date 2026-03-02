import { Participant, StandingRow, StandingsInputMatch } from "./types.js";

type StandingsInput = {
  participants: Participant[];
  matches: StandingsInputMatch[];
  isTeams?: boolean;
};

const getParticipantIds = (match: StandingsInputMatch, isTeams: boolean) => ({
  home: isTeams ? match.homeTeamId ?? null : match.homePlayerId ?? null,
  away: isTeams ? match.awayTeamId ?? null : match.awayPlayerId ?? null
});

export const computeStandings = ({ participants, matches, isTeams = false }: StandingsInput) => {
  const map = new Map<string, StandingRow>();

  for (const participant of participants) {
    map.set(participant.id, {
      participantId: participant.id,
      name: participant.name,
      played: 0,
      wins: 0,
      losses: 0,
      pointsFor: 0,
      pointsAgainst: 0,
      pointDifference: 0
    });
  }

  const headToHead = new Map<string, string>();

  for (const match of matches) {
    if (!["COMPLETED", "LOCKED"].includes(match.status)) {
      continue;
    }

    const ids = getParticipantIds(match, isTeams);
    if (!ids.home || !ids.away || match.homeScore == null || match.awayScore == null) {
      continue;
    }

    const home = map.get(ids.home);
    const away = map.get(ids.away);
    if (!home || !away) {
      continue;
    }

    home.played += 1;
    away.played += 1;
    home.pointsFor += match.homeScore;
    home.pointsAgainst += match.awayScore;
    away.pointsFor += match.awayScore;
    away.pointsAgainst += match.homeScore;

    if (match.winnerRef === ids.home) {
      home.wins += 1;
      away.losses += 1;
      headToHead.set([ids.home, ids.away].sort().join(":"), ids.home);
    } else if (match.winnerRef === ids.away) {
      away.wins += 1;
      home.losses += 1;
      headToHead.set([ids.home, ids.away].sort().join(":"), ids.away);
    }
  }

  const rows = Array.from(map.values()).map((row) => ({
    ...row,
    pointDifference: row.pointsFor - row.pointsAgainst
  }));

  return rows.sort((left, right) => {
    if (right.wins !== left.wins) {
      return right.wins - left.wins;
    }
    if (right.pointDifference !== left.pointDifference) {
      return right.pointDifference - left.pointDifference;
    }

    const key = [left.participantId, right.participantId].sort().join(":");
    const winner = headToHead.get(key);
    if (winner) {
      if (winner === left.participantId) {
        return -1;
      }
      if (winner === right.participantId) {
        return 1;
      }
    }

    return left.name.localeCompare(right.name);
  });
};
