import fp from "fastify-plugin";
import { FastifyReply, FastifyRequest } from "fastify";
import { readCookieValue, sessionCookieName, verifySessionToken } from "../lib/session.js";

type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: "PLATFORM_ADMIN" | "TOURNAMENT_ADMIN";
  status: "PENDING" | "ACTIVE" | "DISABLED";
};

const unauthorized = (message = "Authentication required") => {
  const error = new Error(message);
  (error as Error & { statusCode?: number }).statusCode = 401;
  return error;
};

const forbidden = (message = "Forbidden") => {
  const error = new Error(message);
  (error as Error & { statusCode?: number }).statusCode = 403;
  return error;
};

export default fp(async (app) => {
  app.decorateRequest("currentUser", null);

  app.decorate("requireAuth", async (request: FastifyRequest) => {
    if (!request.currentUser) {
      throw unauthorized();
    }
    return request.currentUser;
  });

  app.decorate(
    "requireRole",
    async (request: FastifyRequest, roles: Array<"PLATFORM_ADMIN" | "TOURNAMENT_ADMIN">) => {
      const user = await app.requireAuth(request);
      if (!roles.includes(user.role)) {
        throw forbidden();
      }
      return user;
    }
  );

  app.decorate(
    "requireTournamentAccess",
    async (request: FastifyRequest, tournamentId: string) => {
      const user = await app.requireAuth(request);
      if (user.role === "PLATFORM_ADMIN") {
        return user;
      }

      const assignment = await app.prisma.tournamentAdminAssignment.findFirst({
        where: {
          tournamentId,
          userId: user.id
        }
      });

      if (!assignment) {
        throw forbidden("No access to this tournament");
      }

      return user;
    }
  );

  app.addHook("onRequest", async (request) => {
    const token = readCookieValue(request.headers.cookie, sessionCookieName);
    const payload = verifySessionToken(token);
    if (!payload) {
      request.currentUser = null;
      return;
    }

    const user = await app.prisma.user.findUnique({
      where: { id: payload.userId }
    });

    if (!user || user.status !== "ACTIVE") {
      request.currentUser = null;
      return;
    }

    request.currentUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status
    };
  });
});

declare module "fastify" {
  interface FastifyInstance {
    requireAuth: (request: FastifyRequest) => Promise<AuthUser>;
    requireRole: (
      request: FastifyRequest,
      roles: Array<"PLATFORM_ADMIN" | "TOURNAMENT_ADMIN">
    ) => Promise<AuthUser>;
    requireTournamentAccess: (request: FastifyRequest, tournamentId: string) => Promise<AuthUser>;
  }

  interface FastifyRequest {
    currentUser: AuthUser | null;
  }

  interface FastifyReply {
    setSessionCookie?: (token: string) => void;
  }
}
