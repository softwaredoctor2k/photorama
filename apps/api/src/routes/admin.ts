import { FastifyInstance } from "fastify";
import { z } from "zod";
import { hashPassword } from "../lib/passwords.js";

const createTournamentAdminSchema = z
  .object({
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(8),
    tournamentIds: z.array(z.string().min(1)).optional()
  })
  .strict();

const assignmentSchema = z
  .object({
    tournamentIds: z.array(z.string().min(1))
  })
  .strict();

const resetPasswordSchema = z
  .object({
    password: z.string().min(8)
  })
  .strict();

const adminIdParams = z.object({ id: z.string().min(1) });

export const registerAdminRoutes = async (app: FastifyInstance) => {
  app.get("/api/admin/tournament-admins", async (request) => {
    await app.requireRole(request, ["PLATFORM_ADMIN"]);

    const admins = await app.prisma.user.findMany({
      where: { role: "TOURNAMENT_ADMIN" },
      include: {
        assignments: {
          include: {
            tournament: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return admins.map((admin) => ({
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      status: admin.status,
      approvedAt: admin.approvedAt,
      tournamentIds: admin.assignments.map((assignment) => assignment.tournamentId),
      tournaments: admin.assignments.map((assignment) => ({
        id: assignment.tournament.id,
        name: assignment.tournament.name
      }))
    }));
  });

  app.post("/api/admin/tournament-admins", async (request, reply) => {
    await app.requireRole(request, ["PLATFORM_ADMIN"]);
    const body = createTournamentAdminSchema.parse(request.body);

    const user = await app.prisma.user.create({
      data: {
        name: body.name,
        email: body.email,
        passwordHash: hashPassword(body.password),
        role: "TOURNAMENT_ADMIN",
        status: "PENDING",
        assignments: body.tournamentIds?.length
          ? {
              create: body.tournamentIds.map((tournamentId) => ({
                tournamentId
              }))
            }
          : undefined
      },
      include: {
        assignments: true
      }
    });

    return reply.code(201).send({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      tournamentIds: user.assignments.map((assignment) => assignment.tournamentId)
    });
  });

  app.post("/api/admin/tournament-admins/:id/approve", async (request) => {
    const currentUser = await app.requireRole(request, ["PLATFORM_ADMIN"]);
    const params = adminIdParams.parse(request.params);

    return app.prisma.user.update({
      where: { id: params.id },
      data: {
        status: "ACTIVE",
        approvedAt: new Date(),
        approvedByUserId: currentUser.id
      }
    });
  });

  app.post("/api/admin/tournament-admins/:id/reject", async (request) => {
    await app.requireRole(request, ["PLATFORM_ADMIN"]);
    const params = adminIdParams.parse(request.params);

    return app.prisma.user.update({
      where: { id: params.id },
      data: {
        status: "DISABLED"
      }
    });
  });

  app.post("/api/admin/tournament-admins/:id/assignments", async (request) => {
    await app.requireRole(request, ["PLATFORM_ADMIN"]);
    const params = adminIdParams.parse(request.params);
    const body = assignmentSchema.parse(request.body);

    await app.prisma.$transaction(async (transaction) => {
      await transaction.tournamentAdminAssignment.deleteMany({
        where: { userId: params.id }
      });

      if (body.tournamentIds.length > 0) {
        await transaction.tournamentAdminAssignment.createMany({
          data: body.tournamentIds.map((tournamentId) => ({
            userId: params.id,
            tournamentId
          }))
        });
      }
    });

    return {
      success: true,
      userId: params.id,
      tournamentIds: body.tournamentIds
    };
  });

  app.post("/api/admin/tournament-admins/:id/reset-password", async (request) => {
    await app.requireRole(request, ["PLATFORM_ADMIN"]);
    const params = adminIdParams.parse(request.params);
    const body = resetPasswordSchema.parse(request.body);

    const updated = await app.prisma.user.update({
      where: {
        id: params.id,
        role: "TOURNAMENT_ADMIN"
      },
      data: {
        passwordHash: hashPassword(body.password)
      },
      select: {
        id: true,
        email: true
      }
    });

    return {
      success: true,
      userId: updated.id,
      email: updated.email
    };
  });
};
