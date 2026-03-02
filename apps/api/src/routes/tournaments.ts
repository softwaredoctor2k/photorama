import { FastifyInstance } from "fastify";
import { z } from "zod";
import { planFixtures } from "../lib/planner.js";
import { renderShareablePng } from "../lib/shareables.js";
import { computeStandings } from "../lib/standings.js";
import { AuditActionValue, TournamentFormatValue } from "../lib/types.js";

const dayCodeSchema = z.enum(["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]);
const daysOfWeekSchema = z.array(
  z.preprocess(
    (value) => (typeof value === "string" ? value.trim().toUpperCase() : value),
    dayCodeSchema
  )
);

const tournamentSchema = z.object({
  name: z.string().min(2),
  managerName: z.string().min(2).optional(),
  location: z.string().min(2),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  format: z.enum(["ROUND_ROBIN_SINGLES", "ROUND_ROBIN_DOUBLES", "KNOCKOUT_SINGLES"]),
  scoringRules: z.object({
    pointsPerGame: z.number().int().positive(),
    bestOf: z.number().int().positive()
  }),
  courtCount: z.number().int().min(1).max(8),
  matchDuration: z.number().int().min(10).max(90),
  sessionMinutes: z.number().int().min(60).max(240),
  daysOfWeek: daysOfWeekSchema,
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  randomSeed: z.string().min(1),
  adminPinHint: z.string().optional()
});

const playerSchema = z.object({
  name: z.string().min(2),
  age: z.number().int().min(5).max(90),
  isJunior: z.boolean().default(false),
  shareStatsPublic: z.boolean().default(false),
  skillLevel: z.string().min(2),
  phone: z.string().min(7, "Phone number is required."),
  email: z.string().email("A valid email address is required.")
});

const teamSchema = z
  .object({
    name: z.string().min(2),
    playerIds: z.array(z.string().min(1)).min(2).max(2)
  })
  .refine((value) => new Set(value.playerIds).size === value.playerIds.length, {
    path: ["playerIds"],
    message: "A doubles team must contain two different players."
  });

const tournamentUpdateSchema = z.object({
  name: z.string().min(2),
  managerName: z.string().min(2).optional(),
  location: z.string().min(2),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  format: z.enum(["ROUND_ROBIN_SINGLES", "ROUND_ROBIN_DOUBLES", "KNOCKOUT_SINGLES"]),
  scoringRules: z.object({
    pointsPerGame: z.number().int().positive(),
    bestOf: z.number().int().positive()
  }),
  courtCount: z.number().int().min(1).max(8),
  matchDuration: z.number().int().min(10).max(90),
  sessionMinutes: z.number().int().min(60).max(240),
  daysOfWeek: daysOfWeekSchema,
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  randomSeed: z.string().min(1),
  adminPinHint: z.string().optional()
});

const fixtureStageSchema = z.enum(["LEAGUE", "SEMI", "FINAL", "THIRD_PLACE"]);
const manualFixtureSchema = z.union([
  z.object({
    id: z.string().min(1),
    stage: fixtureStageSchema,
    homeTeamId: z.string().min(1),
    awayTeamId: z.string().min(1),
    preferredDay: z.number().int().min(0).optional(),
    preferredSlot: z.number().int().min(0).optional(),
    locked: z.boolean().optional()
  }),
  z.object({
    action: z.literal("REMOVE"),
    matchKey: z.object({
      stage: fixtureStageSchema,
      homeTeamId: z.string().min(1),
      awayTeamId: z.string().min(1)
    })
  })
]);

const generateFixturesRequestSchema = z.object({
  fixturesMode: z.enum(["AUTO", "MANUAL", "HYBRID"]).default("AUTO"),
  manualFixtures: z.array(manualFixtureSchema).default([]),
  maxMatchesPerTeamPerDay: z.number().int().min(1).optional(),
  maxMatchesPerTeamTotal: z.number().int().min(1).optional()
});

const adhocMatchSchema = z
  .object({
    stage: fixtureStageSchema.default("LEAGUE"),
    homePlayerId: z.string().min(1).optional(),
    awayPlayerId: z.string().min(1).optional(),
    homeTeamId: z.string().min(1).optional(),
    awayTeamId: z.string().min(1).optional(),
    courtNumber: z.number().int().min(1).optional(),
    playedAt: z.string().datetime().optional()
  })
  .superRefine((value, context) => {
    const playerBased = Boolean(value.homePlayerId || value.awayPlayerId);
    const teamBased = Boolean(value.homeTeamId || value.awayTeamId);

    if (playerBased && teamBased) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Choose either players or teams for an ad hoc match, not both."
      });
    }

    if (!playerBased && !teamBased) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Select players or teams for the ad hoc match."
      });
    }

    if (playerBased && (!value.homePlayerId || !value.awayPlayerId)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Both home and away players are required."
      });
    }

    if (teamBased && (!value.homeTeamId || !value.awayTeamId)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Both home and away teams are required."
      });
    }

    if (value.homePlayerId && value.awayPlayerId && value.homePlayerId === value.awayPlayerId) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "A player cannot play against themselves."
      });
    }

    if (value.homeTeamId && value.awayTeamId && value.homeTeamId === value.awayTeamId) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "A team cannot play against itself."
      });
    }
  });

const buildPlannerInput = (
  tournament: {
    format: TournamentFormatValue;
    randomSeed: string;
    players: Array<{ id: string; name: string }>;
    teams: Array<{ id: string; name: string }>;
    startDate: Date;
    courtCount: number;
    matchDuration: number;
    sessionMinutes: number;
    daysOfWeek: string[];
    startTime: string;
    endTime: string;
    scoringRules: unknown;
  },
  body: z.infer<typeof generateFixturesRequestSchema>
) => ({
  format: tournament.format,
  randomSeed: tournament.randomSeed,
  players: tournament.players.map((player) => ({ id: player.id, name: player.name })),
  teams: tournament.teams.map((team) => ({ id: team.id, name: team.name })),
  startDate: tournament.startDate,
  courtCount: tournament.courtCount,
  matchDuration: tournament.matchDuration,
  sessionMinutes: tournament.sessionMinutes,
  daysOfWeek: tournament.daysOfWeek,
  windowStart: tournament.startTime,
  windowEnd: tournament.endTime,
  fixturesMode: body.fixturesMode,
  manualFixtures: body.manualFixtures,
  maxMatchesPerTeamPerDay: body.maxMatchesPerTeamPerDay,
  maxMatchesPerTeamTotal: body.maxMatchesPerTeamTotal,
  doubleRoundRobin:
    typeof (tournament.scoringRules as Record<string, unknown>)?.doubleRoundRobin === "boolean"
      ? Boolean((tournament.scoringRules as Record<string, unknown>).doubleRoundRobin)
      : false
});

const writeAuditLog = async (
  app: FastifyInstance,
  tournamentId: string,
  action: AuditActionValue,
  actor: string,
  payload: unknown
) =>
  app.prisma.auditLog.create({
    data: {
      tournamentId,
      action,
      actor,
      payload: payload as never
    }
  });

const validateTeamPlayers = async (
  app: FastifyInstance,
  tournamentId: string,
  playerIds: string[],
  ignoreTeamId?: string
) => {
  const existingAssignments = await app.prisma.teamPlayer.findMany({
    where: {
      playerId: {
        in: playerIds
      },
      team: {
        tournamentId,
        ...(ignoreTeamId ? { id: { not: ignoreTeamId } } : {})
      }
    },
    include: {
      player: true,
      team: true
    }
  });

  if (existingAssignments.length > 0) {
    const assignment = existingAssignments[0];
    const error = new Error(
      `${assignment.player.name} is already assigned to team "${assignment.team.name}".`
    );
    (error as Error & { statusCode?: number }).statusCode = 409;
    throw error;
  }
};

export const registerTournamentRoutes = async (app: FastifyInstance) => {
  app.post(
    "/api/tournaments",
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: "1 minute"
        }
      }
    },
    async (request, reply) => {
      await app.requireRole(request, ["PLATFORM_ADMIN"]);
      const body = tournamentSchema.parse(request.body) as z.infer<typeof tournamentSchema>;

      const tournament = await app.prisma.tournament.create({
        data: {
          ...body,
          startDate: new Date(body.startDate),
          endDate: new Date(body.endDate)
        }
      });

      await writeAuditLog(app, tournament.id, "CREATE_TOURNAMENT", "public", {
        tournamentId: tournament.id
      });

      return reply.code(201).send(tournament);
    }
  );

  app.get("/api/tournaments", async (request) => {
      const user = await app.requireAuth(request);
      if (user.role === "PLATFORM_ADMIN") {
        return app.prisma.tournament.findMany({
          orderBy: {
            createdAt: "desc"
          }
        });
      }

      return app.prisma.tournament.findMany({
        where: {
          adminAssignments: {
            some: {
              userId: user.id
            }
          }
        },
        orderBy: {
          createdAt: "desc"
        }
      });
    }
  );

  app.get("/api/players", async (request) => {
    await app.requireAuth(request);
    const query = z
      .object({
        q: z.string().optional()
      })
      .parse(request.query);

    const sharedPlayers = await app.prisma.player.findMany({
      where: {
        shareStatsPublic: true
      },
      orderBy: {
        name: "asc"
      },
      select: {
        id: true,
        name: true,
        age: true,
        isJunior: true,
        shareStatsPublic: true,
        skillLevel: true,
        email: true,
        tournamentId: true,
        tournament: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    const normalizedQuery = query.q?.trim().toLowerCase() ?? "";
    const filteredPlayers = normalizedQuery
      ? sharedPlayers.filter(
          (player) =>
            player.name.toLowerCase().includes(normalizedQuery) ||
            (player.email ?? "").toLowerCase().includes(normalizedQuery)
        )
      : sharedPlayers;

    const grouped = new Map<
      string,
      {
        playerIds: string[];
        displayPlayerId: string;
        name: string;
        age: number;
        isJunior: boolean;
        skillLevel: string;
        email?: string | null;
        tournaments: Array<{ id: string; name: string }>;
      }
    >();

    for (const player of filteredPlayers) {
      const key = player.email?.toLowerCase() || `player:${player.id}`;
      const existing = grouped.get(key);

      if (existing) {
        existing.playerIds.push(player.id);
        if (!existing.tournaments.some((entry) => entry.id === player.tournament.id)) {
          existing.tournaments.push(player.tournament);
        }
        continue;
      }

      grouped.set(key, {
        playerIds: [player.id],
        displayPlayerId: player.id,
        name: player.name,
        age: player.age,
        isJunior: player.isJunior,
        skillLevel: player.skillLevel,
        email: player.email,
        tournaments: [player.tournament]
      });
    }

    const prisma = app.prisma as any;
    const groupedRecords = Array.from(grouped.values());

    return Promise.all(
      groupedRecords.map(async (record) => {
        const relatedMatches = await app.prisma.match.findMany({
          where: {
            OR: [
              {
                homePlayerId: {
                  in: record.playerIds
                }
              },
              {
                awayPlayerId: {
                  in: record.playerIds
                }
              }
            ]
          },
          select: {
            id: true,
            homePlayerId: true,
            awayPlayerId: true,
            homeScore: true,
            awayScore: true,
            winnerRef: true,
            status: true
          }
        });

        const matchIds = relatedMatches.map((match) => match.id);
        const rallyEvents =
          matchIds.length === 0
            ? []
            : await prisma.rallyEvent.findMany({
                where: {
                  matchId: {
                    in: matchIds
                  }
                },
                select: {
                  scoringPlayerId: true,
                  faultPlayerId: true,
                  shotType: true,
                  note: true
                }
              });

        const finalizedMatches = relatedMatches.filter((match: { status: string }) =>
          ["COMPLETED", "LOCKED"].includes(match.status)
        );
        const pointsWonEvents = rallyEvents.filter((event: { scoringPlayerId?: string | null }) =>
          record.playerIds.includes(event.scoringPlayerId ?? "")
        );
        const serveMistakes = rallyEvents.filter(
          (event: { faultPlayerId?: string | null; note?: string | null }) =>
            record.playerIds.includes(event.faultPlayerId ?? "") &&
            typeof event.note === "string" &&
            event.note.startsWith("[SERVE_FAULT]")
        ).length;

        let matchesWon = 0;
        let matchesLost = 0;
        let pointsWon = 0;
        let pointsLost = 0;

        for (const match of finalizedMatches) {
          const onHomeSide = record.playerIds.includes(match.homePlayerId ?? "");
          const onAwaySide = record.playerIds.includes(match.awayPlayerId ?? "");

          if (onHomeSide) {
            pointsWon += match.homeScore ?? 0;
            pointsLost += match.awayScore ?? 0;
          } else if (onAwaySide) {
            pointsWon += match.awayScore ?? 0;
            pointsLost += match.homeScore ?? 0;
          }

          if (match.winnerRef) {
            if (record.playerIds.includes(match.winnerRef)) {
              matchesWon += 1;
            } else {
              matchesLost += 1;
            }
          }
        }

        return {
          playerId: record.displayPlayerId,
          name: record.name,
          age: record.age,
          isJunior: record.isJunior,
          skillLevel: record.skillLevel,
          email: record.email,
          tournaments: record.tournaments,
          matchesPlayed: finalizedMatches.length,
          matchesWon,
          matchesLost,
          pointsWon,
          pointsLost,
          totalPointsWon: pointsWonEvents.length,
          serveMistakes
        };
      })
    );
  });

  app.get("/api/tournaments/:id", async (request) => {
    const params = z.object({ id: z.string().min(1) }).parse(request.params);
    await app.requireTournamentAccess(request, params.id);

    return app.prisma.tournament.findUniqueOrThrow({
      where: { id: params.id },
      include: {
        players: true,
        teams: {
          include: {
            players: {
              include: {
                player: true
              }
            }
          }
        },
        matches: {
          orderBy: [{ scheduledAt: "asc" }, { courtNumber: "asc" }]
        }
      }
    });
  });

  app.patch("/api/tournaments/:id", async (request) => {
    const params = z.object({ id: z.string().min(1) }).parse(request.params);
    const body = tournamentUpdateSchema.parse(request.body);
    await app.requireTournamentAccess(request, params.id);

    return app.prisma.tournament.update({
      where: { id: params.id },
      data: {
        ...body,
        startDate: new Date(body.startDate),
        endDate: new Date(body.endDate)
      }
    });
  });

  app.post("/api/tournaments/:id/players", async (request, reply) => {
    const params = z.object({ id: z.string().min(1) }).parse(request.params);
    await app.requireTournamentAccess(request, params.id);
    const body = playerSchema.parse(request.body);

    const player = await app.prisma.player.create({
      data: {
        tournamentId: params.id,
        ...body
      }
    });

    return reply.code(201).send(player);
  });

  app.patch("/api/players/:id", async (request) => {
    const params = z.object({ id: z.string().min(1) }).parse(request.params);
    const body = playerSchema.parse(request.body);

    const existingPlayer = await app.prisma.player.findUniqueOrThrow({
      where: { id: params.id },
      select: {
        id: true,
        tournamentId: true
      }
    });

    await app.requireTournamentAccess(request, existingPlayer.tournamentId);

    return app.prisma.player.update({
      where: { id: existingPlayer.id },
      data: body
    });
  });

  app.get("/api/players/:id/overall-stats", async (request) => {
    const params = z.object({ id: z.string().min(1) }).parse(request.params);

    const player = await app.prisma.player.findUniqueOrThrow({
      where: { id: params.id },
      select: {
        id: true,
        tournamentId: true,
        email: true
      }
    });
    await app.requireTournamentAccess(request, player.tournamentId);

    const relatedPlayers = player.email
      ? await app.prisma.player.findMany({
          where: {
            email: player.email
          },
          select: {
            id: true
          }
        })
      : [{ id: player.id }];

    const relatedPlayerIds = relatedPlayers.map((entry) => entry.id);
    const relatedMatches = await app.prisma.match.findMany({
      where: {
        OR: [
          {
            homePlayerId: {
              in: relatedPlayerIds
            }
          },
          {
            awayPlayerId: {
              in: relatedPlayerIds
            }
          }
        ]
      },
      select: {
        id: true,
        homePlayerId: true,
        awayPlayerId: true,
        homeScore: true,
        awayScore: true,
        winnerRef: true,
        status: true
      }
    });

    const prisma = app.prisma as any;
    const matchIds = relatedMatches.map((match: { id: string }) => match.id);
    const rallyEvents =
      matchIds.length === 0
        ? []
        : await prisma.rallyEvent.findMany({
            where: {
              matchId: {
                in: matchIds
              }
            },
            select: {
              scoringPlayerId: true,
              faultPlayerId: true,
              shotType: true,
              note: true
            }
          });

    const finalizedMatches = relatedMatches.filter((match: { status: string }) =>
      ["COMPLETED", "LOCKED"].includes(match.status)
    );
    const shotKeys = ["SMASH", "DROP", "NET", "CLEAR", "DRIVE", "LIFT", "PUSH", "OTHER"] as const;
    const pointsWonEvents = rallyEvents.filter((event: { scoringPlayerId?: string | null }) =>
      relatedPlayerIds.includes(event.scoringPlayerId ?? "")
    );
    const shotCounts = Object.fromEntries(shotKeys.map((key) => [key, 0])) as Record<
      (typeof shotKeys)[number],
      number
    >;

    for (const event of pointsWonEvents) {
      shotCounts[event.shotType as (typeof shotKeys)[number]] += 1;
    }

    const totalTrackedShots = pointsWonEvents.length;
    const percentageFor = (shot: (typeof shotKeys)[number]) =>
      totalTrackedShots === 0 ? 0 : Math.round((shotCounts[shot] / totalTrackedShots) * 100);

    const serveMistakes = rallyEvents.filter(
      (event: { faultPlayerId?: string | null; note?: string | null }) =>
        relatedPlayerIds.includes(event.faultPlayerId ?? "") &&
        typeof event.note === "string" &&
        event.note.startsWith("[SERVE_FAULT]")
    ).length;

    let matchesWon = 0;
    let matchesLost = 0;
    let pointsWon = 0;
    let pointsLost = 0;

    for (const match of finalizedMatches) {
      const onHomeSide = relatedPlayerIds.includes(match.homePlayerId ?? "");
      const onAwaySide = relatedPlayerIds.includes(match.awayPlayerId ?? "");

      if (onHomeSide) {
        pointsWon += match.homeScore ?? 0;
        pointsLost += match.awayScore ?? 0;
      } else if (onAwaySide) {
        pointsWon += match.awayScore ?? 0;
        pointsLost += match.homeScore ?? 0;
      }

      if (match.winnerRef) {
        if (relatedPlayerIds.includes(match.winnerRef)) {
          matchesWon += 1;
        } else {
          matchesLost += 1;
        }
      }
    }

    return {
      playerId: player.id,
      comparedBy: player.email ? "EMAIL" : "PLAYER",
      sourcePlayers: relatedPlayerIds.length,
      matchesPlayed: finalizedMatches.length,
      matchesWon,
      matchesLost,
      pointsWon,
      pointsLost,
      totalPointsWon: pointsWonEvents.length,
      totalTrackedShots,
      shotCounts,
      shotPercentages: {
        smash: percentageFor("SMASH"),
        push: percentageFor("PUSH"),
        drop: percentageFor("DROP"),
        clear: percentageFor("CLEAR"),
        drive: percentageFor("DRIVE"),
        lift: percentageFor("LIFT"),
        net: percentageFor("NET"),
        other: percentageFor("OTHER")
      },
      serveMistakes
    };
  });

  app.post("/api/tournaments/:id/teams", async (request, reply) => {
    const params = z.object({ id: z.string().min(1) }).parse(request.params);
    await app.requireTournamentAccess(request, params.id);
    const body = teamSchema.parse(request.body);
    await validateTeamPlayers(app, params.id, body.playerIds);

    const team = await app.prisma.team.create({
      data: {
        tournamentId: params.id,
        name: body.name,
        players: {
          create: body.playerIds.map((playerId) => ({
            playerId
          }))
        }
      },
      include: {
        players: true
      }
    });

    return reply.code(201).send(team);
  });

  app.patch("/api/teams/:id", async (request) => {
    const params = z.object({ id: z.string().min(1) }).parse(request.params);
    const body = teamSchema.parse(request.body);

    const existingTeam = await app.prisma.team.findUniqueOrThrow({
      where: { id: params.id },
      select: {
        id: true,
        tournamentId: true
      }
    });

    await app.requireTournamentAccess(request, existingTeam.tournamentId);
    await validateTeamPlayers(app, existingTeam.tournamentId, body.playerIds, existingTeam.id);

    await app.prisma.$transaction(async (transaction) => {
      await transaction.team.update({
        where: { id: existingTeam.id },
        data: {
          name: body.name
        }
      });

      await transaction.teamPlayer.deleteMany({
        where: { teamId: existingTeam.id }
      });

      await transaction.teamPlayer.createMany({
        data: body.playerIds.map((playerId) => ({
          teamId: existingTeam.id,
          playerId
        }))
      });
    });

    return app.prisma.team.findUniqueOrThrow({
      where: { id: existingTeam.id },
      include: {
        players: {
          include: {
            player: true
          }
        }
      }
    });
  });

  app.post("/api/tournaments/:id/adhoc-matches", async (request, reply) => {
    const params = z.object({ id: z.string().min(1) }).parse(request.params);
    const body = adhocMatchSchema.parse(request.body);
    await app.requireTournamentAccess(request, params.id);

    const tournament = await app.prisma.tournament.findUniqueOrThrow({
      where: { id: params.id },
      include: {
        players: {
          select: { id: true }
        },
        teams: {
          select: { id: true }
        },
        matches: {
          select: {
            roundNumber: true,
            slotIndex: true
          },
          orderBy: {
            slotIndex: "desc"
          },
          take: 1
        }
      }
    });

    const validPlayerIds = new Set(tournament.players.map((player) => player.id));
    const validTeamIds = new Set(tournament.teams.map((team) => team.id));

    if (body.homePlayerId && !validPlayerIds.has(body.homePlayerId)) {
      const error = new Error("Home player does not belong to this tournament.");
      (error as Error & { statusCode?: number }).statusCode = 400;
      throw error;
    }

    if (body.awayPlayerId && !validPlayerIds.has(body.awayPlayerId)) {
      const error = new Error("Away player does not belong to this tournament.");
      (error as Error & { statusCode?: number }).statusCode = 400;
      throw error;
    }

    if (body.homeTeamId && !validTeamIds.has(body.homeTeamId)) {
      const error = new Error("Home team does not belong to this tournament.");
      (error as Error & { statusCode?: number }).statusCode = 400;
      throw error;
    }

    if (body.awayTeamId && !validTeamIds.has(body.awayTeamId)) {
      const error = new Error("Away team does not belong to this tournament.");
      (error as Error & { statusCode?: number }).statusCode = 400;
      throw error;
    }

    const playedAt = body.playedAt ? new Date(body.playedAt) : new Date();
    if (playedAt.getTime() > Date.now()) {
      const error = new Error("Ad hoc matches can only be added for current or past time.");
      (error as Error & { statusCode?: number }).statusCode = 409;
      throw error;
    }

    const lastMatch = tournament.matches[0];

    const match = await app.prisma.match.create({
      data: {
        tournamentId: params.id,
        stage: body.stage,
        roundNumber: (lastMatch?.roundNumber ?? 0) + 1,
        slotIndex: (lastMatch?.slotIndex ?? -1) + 1,
        courtNumber: body.courtNumber ?? 1,
        scheduledAt: playedAt,
        homePlayerId: body.homePlayerId,
        awayPlayerId: body.awayPlayerId,
        homeTeamId: body.homeTeamId,
        awayTeamId: body.awayTeamId,
        isBye: false,
        status: "SCHEDULED"
      }
    });

    return reply.code(201).send(match);
  });

  app.post("/api/tournaments/:id/generate-fixtures", async (request) => {
    const params = z.object({ id: z.string().min(1) }).parse(request.params);
    await app.requireTournamentAccess(request, params.id);
    const body = generateFixturesRequestSchema.parse(request.body ?? {});

    const tournament = await app.prisma.tournament.findUniqueOrThrow({
      where: { id: params.id },
      include: {
        players: true,
        teams: true,
        matches: true
      }
    });

    const planned = planFixtures(buildPlannerInput(tournament, body));

    if (planned.validationErrors.length > 0 || planned.schedulingConflicts.length > 0) {
      return planned;
    }

    await app.prisma.$transaction(async (transaction) => {
      await transaction.match.deleteMany({
        where: { tournamentId: tournament.id }
      });

      await transaction.match.createMany({
        data: planned.fixtures.map((match) => ({
          tournamentId: tournament.id,
          stage: match.stage ?? "LEAGUE",
          roundNumber: match.roundNumber,
          slotIndex: match.slotIndex,
          courtNumber: match.courtNumber,
          scheduledAt: match.scheduledAt,
          homePlayerId: match.homePlayerId,
          awayPlayerId: match.awayPlayerId,
          homeTeamId: match.homeTeamId,
          awayTeamId: match.awayTeamId,
          byePlayerId: match.byePlayerId,
          isBye: match.isBye,
          winnerRef: match.winnerRef,
          status: match.isBye ? "LOCKED" : "SCHEDULED"
        }))
      });

      await transaction.auditLog.create({
        data: {
          tournamentId: tournament.id,
          action: "GENERATE_FIXTURES",
          actor: "organizer",
          payload: {
            matchCount: planned.fixtures.length,
            fixturesMode: body.fixturesMode
          }
        }
      });
    });

    return planned;
  });

  app.post("/api/tournaments/:id/plan-fixtures", async (request) => {
    const params = z.object({ id: z.string().min(1) }).parse(request.params);
    await app.requireTournamentAccess(request, params.id);
    const body = generateFixturesRequestSchema.parse(request.body ?? {});

    const tournament = await app.prisma.tournament.findUniqueOrThrow({
      where: { id: params.id },
      include: {
        players: true,
        teams: true
      }
    });

    return planFixtures(buildPlannerInput(tournament, body));
  });

  app.get("/api/tournaments/:id/standings", async (request) => {
    const params = z.object({ id: z.string().min(1) }).parse(request.params);
    await app.requireTournamentAccess(request, params.id);

    const tournament = await app.prisma.tournament.findUniqueOrThrow({
      where: { id: params.id },
      include: {
        players: true,
        teams: true,
        matches: true
      }
    });

    return computeStandings({
      participants:
        (tournament.format as TournamentFormatValue) === "ROUND_ROBIN_DOUBLES"
          ? tournament.teams.map((team: { id: string; name: string }) => ({ id: team.id, name: team.name }))
          : tournament.players.map((player: { id: string; name: string }) => ({ id: player.id, name: player.name })),
      matches: tournament.matches.filter((match) => match.stage === "LEAGUE"),
      isTeams: (tournament.format as TournamentFormatValue) === "ROUND_ROBIN_DOUBLES"
    });
  });

  app.get("/api/tournaments/:id/player-stats", async (request) => {
    const params = z.object({ id: z.string().min(1) }).parse(request.params);
    await app.requireTournamentAccess(request, params.id);

    const tournament = await app.prisma.tournament.findUniqueOrThrow({
      where: { id: params.id },
      include: {
        players: true,
        matches: {
          select: {
            id: true
          }
        }
      }
    });

    const prisma = app.prisma as any;
    const matchIds = tournament.matches.map((match: { id: string }) => match.id);
    const rallyEvents =
      matchIds.length === 0
        ? []
        : await prisma.rallyEvent.findMany({
            where: {
              matchId: {
                in: matchIds
              }
            },
            select: {
              scoringPlayerId: true,
              faultPlayerId: true,
              shotType: true,
              note: true
            }
          });

    const shotKeys = ["SMASH", "DROP", "NET", "CLEAR", "DRIVE", "LIFT", "PUSH", "OTHER"] as const;

    return tournament.players.map((player: { id: string }) => {
      const pointsWonEvents = rallyEvents.filter(
        (event: { scoringPlayerId?: string | null }) => event.scoringPlayerId === player.id
      );
      const shotCounts = Object.fromEntries(shotKeys.map((key) => [key, 0])) as Record<
        (typeof shotKeys)[number],
        number
      >;

      for (const event of pointsWonEvents) {
        shotCounts[event.shotType as (typeof shotKeys)[number]] += 1;
      }

      const totalTrackedShots = pointsWonEvents.length;
      const percentageFor = (shot: (typeof shotKeys)[number]) =>
        totalTrackedShots === 0 ? 0 : Math.round((shotCounts[shot] / totalTrackedShots) * 100);

      const serveMistakes = rallyEvents.filter(
        (event: { faultPlayerId?: string | null; note?: string | null }) =>
          event.faultPlayerId === player.id &&
          typeof event.note === "string" &&
          event.note.startsWith("[SERVE_FAULT]")
      ).length;

      return {
        playerId: player.id,
        totalPointsWon: pointsWonEvents.length,
        totalTrackedShots,
        shotCounts,
        shotPercentages: {
          smash: percentageFor("SMASH"),
          push: percentageFor("PUSH"),
          drop: percentageFor("DROP"),
          clear: percentageFor("CLEAR"),
          drive: percentageFor("DRIVE"),
          lift: percentageFor("LIFT"),
          net: percentageFor("NET"),
          other: percentageFor("OTHER")
        },
        serveMistakes
      };
    });
  });

  app.get("/api/tournaments/:id/shareables/:kind", async (request, reply) => {
    const params = z
      .object({
        id: z.string().min(1),
        kind: z.enum(["poster", "fixtures", "leaderboard"])
      })
      .parse(request.params);

    const tournament = await app.prisma.tournament.findUniqueOrThrow({
      where: { id: params.id },
      include: {
        matches: {
          orderBy: { scheduledAt: "asc" },
          take: 6
        }
      }
    });

    const items =
      params.kind === "poster"
        ? [
            tournament.location,
            `${tournament.startDate.toISOString().slice(0, 10)} to ${tournament.endDate
              .toISOString()
              .slice(0, 10)}`,
            `${tournament.courtCount} courts`,
            `${tournament.matchDuration} minute matches`
          ]
        : params.kind === "fixtures"
          ? tournament.matches.map(
              (match: { courtNumber: number; scheduledAt: Date; roundNumber: number }) =>
                `Court ${match.courtNumber} · ${match.scheduledAt.toISOString().slice(11, 16)} · Round ${match.roundNumber}`
            )
          : ["Leaderboard updates live after every score", "Tie breakers: wins, point diff, head-to-head"];

    const buffer = await renderShareablePng(params.kind, {
      tournamentName: tournament.name,
      title:
        params.kind === "poster"
          ? "Tournament Poster"
          : params.kind === "fixtures"
            ? "Daily Fixtures"
            : "Leaderboard",
      subtitle: tournament.location,
      items
    });

    reply.header("content-type", "image/png");
    return reply.send(buffer);
  });
};
