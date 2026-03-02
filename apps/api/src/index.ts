import { buildApp, prisma } from "./app.js";
import { config } from "./config.js";

const start = async () => {
  const app = await buildApp();

  try {
    await app.listen({ port: config.API_PORT, host: "0.0.0.0" });
  } catch (error) {
    app.log.error(error);
    await prisma.$disconnect();
    process.exit(1);
  }
};

start();
