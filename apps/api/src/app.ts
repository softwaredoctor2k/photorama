import cors from "@fastify/cors";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import { PrismaClient } from "@prisma/client";
import Fastify from "fastify";
import { config } from "./config.js";
import authPlugin from "./plugins/auth.js";
import rateLimitPlugin from "./plugins/rateLimit.js";
import { registerAdminRoutes } from "./routes/admin.js";
import { registerAuthRoutes } from "./routes/auth.js";
import { registerMatchRoutes } from "./routes/matches.js";
import { registerTournamentRoutes } from "./routes/tournaments.js";

export const prisma = new PrismaClient();

export const buildApp = async () => {
  const app = Fastify({ logger: true });

  await app.register(cors, { origin: true, credentials: true });
  await app.register(rateLimitPlugin);
  await app.register(authPlugin);
  await app.register(swagger, {
    openapi: {
      info: {
        title: "Badminton Tournament Manager API",
        version: "0.1.0"
      }
    }
  });
  await app.register(swaggerUi, { routePrefix: "/docs" });

  app.decorate("prisma", prisma);
  app.decorate("siteAdminPin", config.SITE_ADMIN_PIN);

  await registerAuthRoutes(app);
  await registerAdminRoutes(app);
  await registerTournamentRoutes(app);
  await registerMatchRoutes(app);

  app.get("/health", async () => ({ ok: true }));

  return app;
};

declare module "fastify" {
  interface FastifyInstance {
    prisma: PrismaClient;
    siteAdminPin: string;
  }
}
