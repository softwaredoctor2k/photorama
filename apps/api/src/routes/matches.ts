import { FastifyInstance } from "fastify";
import { z } from "zod";

const scoreSchema = z.object({
  homeScore: z.number().int().min(0),
  awayScore: z.number().int().min(0),
  confirm: z.boolean().default(true),
  overrideLock: z.boolean().default(false)
});

const rescheduleSchema = z.object({
  scheduledAt: z.string().datetime()
});

const liveScoreEventSchema = z.object({
  scoringSide: z.enum(["HOME", "AWAY"]),
  serverPlayerId: z.string().min(1).optional(),
  receiverPlayerId: z.string().min(1).optional(),
  scoringPlayerId: z.string().min(1).optional(),
  faultSide: z.enum(["HOME", "AWAY"]).optional(),
  faultPlayerId: z.string().min(1).optional(),
  serveFault: z.boolean().default(false),
  shotType: z.enum(["SMASH", "DROP", "NET", "CLEAR", "DRIVE", "LIFT", "PUSH", "OTHER"]),
  courtZone: z.enum([
    "FRONT_LEFT",
    "FRONT_CENTER",
    "FRONT_RIGHT",
    "MID_LEFT",
    "MID_CENTER",
    "MID_RIGHT",
    "BACK_LEFT",
    "BACK_CENTER",
    "BACK_RIGHT"
  ]),
  note: z.string().max(250).optional()
});

const deriveLiveScore = (
  events: Array<{
    scoringSide: "HOME" | "AWAY";
  }>
) => ({
  homeScore: events.filter((event) => event.scoringSide === "HOME").length,
  awayScore: events.filter((event) => event.scoringSide === "AWAY").length
});

const ensureMatchHasStarted = (scheduledAt: Date) => {
  if (scheduledAt.getTime() > Date.now()) {
    const error = new Error("Scores can only be entered after the scheduled match time starts.");
    (error as Error & { statusCode?: number }).statusCode = 409;
    throw error;
  }
};

export const registerMatchRoutes = async (app: FastifyInstance) => {
  app.patch("/api/matches/:id/schedule", async (request) => {
    const params = z.object({ id: z.string().min(1) }).parse(request.params);
    const body = rescheduleSchema.parse(request.body);

    const match = await app.prisma.match.findUniqueOrThrow({
      where: { id: params.id }
    });
    await app.requireTournamentAccess(request, match.tournamentId);

    return app.prisma.match.update({
      where: { id: match.id },
      data: {
        scheduledAt: new Date(body.scheduledAt)
      }
    });
  });

  app.get("/api/matches/:id/live-score", async (request) => {
    const params = z.object({ id: z.string().min(1) }).parse(request.params);
    const prisma = app.prisma as any;

    const match = await prisma.match.findUniqueOrThrow({
      where: { id: params.id },
      include: {
        homePlayer: true,
        awayPlayer: true,
        homeTeam: {
          include: {
            players: {
              include: {
                player: true
              }
            }
          }
        },
        awayTeam: {
          include: {
            players: {
              include: {
                player: true
              }
            }
          }
        },
        rallyEvents: {
          include: {
            scoringPlayer: true,
            faultPlayer: true
          },
          orderBy: {
            sequenceNumber: "asc"
          }
        }
      }
    });
    await app.requireTournamentAccess(request, match.tournamentId);

    const liveScore = deriveLiveScore(
      match.rallyEvents.map((event: { scoringSide: "HOME" | "AWAY" }) => ({
        scoringSide: event.scoringSide
      }))
    );

    return {
      match,
      liveScore,
      events: match.rallyEvents
    };
  });

  app.post("/api/matches/:id/live-score/events", async (request) => {
    const params = z.object({ id: z.string().min(1) }).parse(request.params);
    const body = liveScoreEventSchema.parse(request.body);
    const prisma = app.prisma as any;

    const match = await prisma.match.findUniqueOrThrow({
      where: { id: params.id },
      include: {
        homeTeam: {
          include: {
            players: {
              include: {
                player: true
              }
            }
          }
        },
        awayTeam: {
          include: {
            players: {
              include: {
                player: true
              }
            }
          }
        }
      }
    });
    await app.requireTournamentAccess(request, match.tournamentId);
    ensureMatchHasStarted(match.scheduledAt);

    if (match.status === "LOCKED") {
      const error = new Error("Locked matches cannot accept live scoring events.");
      (error as Error & { statusCode?: number }).statusCode = 409;
      throw error;
    }

    const validPlayerIds = new Set<string>();
    if (match.homePlayerId) validPlayerIds.add(match.homePlayerId);
    if (match.awayPlayerId) validPlayerIds.add(match.awayPlayerId);
    for (const entry of match.homeTeam?.players ?? []) {
      validPlayerIds.add(entry.playerId);
    }
    for (const entry of match.awayTeam?.players ?? []) {
      validPlayerIds.add(entry.playerId);
    }

    if (body.scoringPlayerId && !validPlayerIds.has(body.scoringPlayerId)) {
      const error = new Error("Scoring player must belong to the scheduled match.");
      (error as Error & { statusCode?: number }).statusCode = 400;
      throw error;
    }
    if (body.serverPlayerId && !validPlayerIds.has(body.serverPlayerId)) {
      const error = new Error("Server must belong to the scheduled match.");
      (error as Error & { statusCode?: number }).statusCode = 400;
      throw error;
    }
    if (body.receiverPlayerId && !validPlayerIds.has(body.receiverPlayerId)) {
      const error = new Error("Receiver must belong to the scheduled match.");
      (error as Error & { statusCode?: number }).statusCode = 400;
      throw error;
    }
    if (
      body.serverPlayerId &&
      body.receiverPlayerId &&
      body.serverPlayerId === body.receiverPlayerId
    ) {
      const error = new Error("Server and receiver must be different players.");
      (error as Error & { statusCode?: number }).statusCode = 400;
      throw error;
    }
    if (body.faultPlayerId && !validPlayerIds.has(body.faultPlayerId)) {
      const error = new Error("Fault player must belong to the scheduled match.");
      (error as Error & { statusCode?: number }).statusCode = 400;
      throw error;
    }
    if (body.serveFault && !body.faultPlayerId) {
      const error = new Error("Select the player who made the serve mistake.");
      (error as Error & { statusCode?: number }).statusCode = 400;
      throw error;
    }

    const created = await app.prisma.$transaction(async (transaction) => {
      const tx = transaction as any;

      const count = await tx.rallyEvent.count({
        where: { matchId: match.id }
      });

      const event = await tx.rallyEvent.create({
        data: {
          matchId: match.id,
          sequenceNumber: count + 1,
          scoringSide: body.scoringSide,
          scoringPlayerId: body.scoringPlayerId,
          faultSide: body.faultSide,
          faultPlayerId: body.faultPlayerId,
          shotType: body.shotType,
          courtZone: body.courtZone,
          note: `${body.serverPlayerId ? `[SERVER:${body.serverPlayerId}]` : ""}${
            body.receiverPlayerId ? `[RECEIVER:${body.receiverPlayerId}]` : ""
          }${body.serveFault ? "[SERVE_FAULT]" : ""}${body.note ? ` ${body.note}` : ""}` || undefined
        },
        include: {
          scoringPlayer: true,
          faultPlayer: true
        }
      });

      const events = await tx.rallyEvent.findMany({
        where: { matchId: match.id },
        orderBy: { sequenceNumber: "asc" },
        select: {
          scoringSide: true
        }
      });

      const liveScore = deriveLiveScore(events);

      await tx.match.update({
        where: { id: match.id },
        data: {
          homeScore: liveScore.homeScore,
          awayScore: liveScore.awayScore,
          winnerRef: null,
          status: "COMPLETED",
          lockedAt: null
        }
      });

      await tx.auditLog.create({
        data: {
          tournamentId: match.tournamentId,
          action: "ENTER_SCORE",
          actor: "organizer",
          payload: {
            matchId: match.id,
            eventId: event.id,
            sequenceNumber: event.sequenceNumber,
            scoringSide: event.scoringSide,
            shotType: event.shotType,
            courtZone: event.courtZone,
            liveScore
          }
        }
      });

      return {
        event,
        liveScore
      };
    });

    return created;
  });

  app.post("/api/matches/:id/score", async (request) => {
    const params = z.object({ id: z.string().min(1) }).parse(request.params);
    const body = scoreSchema.parse(request.body);

    const match = await app.prisma.match.findUniqueOrThrow({
      where: { id: params.id }
    });
    await app.requireTournamentAccess(request, match.tournamentId);
    ensureMatchHasStarted(match.scheduledAt);

    if (match.status === "LOCKED" && !body.overrideLock) {
      const error = new Error("Match is locked");
      (error as Error & { statusCode?: number }).statusCode = 409;
      throw error;
    }

    const winnerRef =
      body.homeScore === body.awayScore
        ? null
        : body.homeScore > body.awayScore
          ? match.homePlayerId ?? match.homeTeamId ?? null
          : match.awayPlayerId ?? match.awayTeamId ?? null;

    const nextStatus = body.confirm ? "LOCKED" : "COMPLETED";

    const updated = await app.prisma.$transaction(async (transaction) => {
      const saved = await transaction.match.update({
        where: { id: match.id },
        data: {
          homeScore: body.homeScore,
          awayScore: body.awayScore,
          winnerRef,
          status: nextStatus,
          lockedAt: body.confirm ? new Date() : null
        }
      });

      await transaction.auditLog.create({
        data: {
          tournamentId: match.tournamentId,
          action: body.overrideLock ? "OVERRIDE_SCORE" : "ENTER_SCORE",
          actor: "organizer",
          payload: {
            matchId: match.id,
            homeScore: body.homeScore,
            awayScore: body.awayScore
          }
        }
      });

      return saved;
    });

    return updated;
  });
};
