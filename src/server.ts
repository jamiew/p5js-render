import { fastify } from './api.ts';

const port = Number(process.env.PORT) || 3000;
// Loopback only by default: the API runs any sketch it is sent and has no auth.
const host = process.env.HOST || '127.0.0.1';

try {
  await fastify.listen({ port, host });
} catch (error) {
  fastify.log.error(error);
  process.exit(1);
}
