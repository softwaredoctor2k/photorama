import fp from "fastify-plugin";
import rateLimit from "@fastify/rate-limit";

export default fp(async (app) => {
  await app.register(rateLimit, {
    global: false,
    max: 60,
    timeWindow: "1 minute"
  });
});
