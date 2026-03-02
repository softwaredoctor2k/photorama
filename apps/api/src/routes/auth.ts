import { FastifyInstance } from "fastify";
import { z } from "zod";
import { canBootstrapRegister, canLoginStatus, platformAdminInitialized } from "../lib/policies.js";
import { hashPassword, verifyPassword } from "../lib/passwords.js";
import {
  buildClearedSessionCookie,
  buildSessionCookie,
  createSessionToken
} from "../lib/session.js";

const bootstrapRegisterSchema = z
  .object({
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(8),
    siteAdminPin: z.string().min(4)
  })
  .strict();

const loginSchema = z
  .object({
    email: z.string().email(),
    password: z.string().min(1)
  })
  .strict();

export const registerAuthRoutes = async (app: FastifyInstance) => {
  app.get("/api/admin/bootstrap/status", async () => {
    const count = await app.prisma.user.count({
      where: { role: "PLATFORM_ADMIN" }
    });

    return { platformAdminInitialized: count > 0 };
  });

  app.post("/api/admin/bootstrap/register", async (request, reply) => {
    const body = bootstrapRegisterSchema.parse(request.body);

    const existingPlatformAdmin = await app.prisma.user.count({
      where: { role: "PLATFORM_ADMIN" }
    });

    if (platformAdminInitialized(existingPlatformAdmin)) {
      const error = new Error("Platform admin already initialized");
      (error as Error & { statusCode?: number }).statusCode = 409;
      throw error;
    }

    if (!canBootstrapRegister(existingPlatformAdmin, body.siteAdminPin === app.siteAdminPin)) {
      const error = new Error("Invalid bootstrap PIN");
      (error as Error & { statusCode?: number }).statusCode = 401;
      throw error;
    }

    const user = await app.prisma.user.create({
      data: {
        name: body.name,
        email: body.email,
        passwordHash: hashPassword(body.password),
        role: "PLATFORM_ADMIN",
        status: "ACTIVE",
        approvedAt: new Date()
      }
    });

    const token = createSessionToken(user.id, user.role);
    reply.header("Set-Cookie", buildSessionCookie(token));
    return {
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    };
  });

  app.post("/api/auth/login", async (request, reply) => {
    const body = loginSchema.parse(request.body);

    const user = await app.prisma.user.findUnique({
      where: { email: body.email }
    });

    if (!user || !verifyPassword(body.password, user.passwordHash)) {
      const error = new Error("Invalid credentials");
      (error as Error & { statusCode?: number }).statusCode = 401;
      throw error;
    }

    if (!canLoginStatus(user.status)) {
      const error = new Error("User is not active");
      (error as Error & { statusCode?: number }).statusCode = 403;
      throw error;
    }

    const token = createSessionToken(user.id, user.role);
    reply.header("Set-Cookie", buildSessionCookie(token));
    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    };
  });

  app.post("/api/auth/logout", async (_, reply) => {
    reply.header("Set-Cookie", buildClearedSessionCookie());
    return { success: true };
  });

  app.get("/api/auth/me", async (request) => {
    const user = await app.requireAuth(request);
    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    };
  });
};
