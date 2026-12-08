import { createApp } from './app.js';
import { env } from './config/env.js';
import { createPrismaStore, prisma } from './db/prismaStore.js';

const store = createPrismaStore(prisma);
const app = createApp(store);

const server = app.listen(env.PORT, () => {
  console.log(`Glide backend listening on http://localhost:${env.PORT}`);
});

async function shutdown() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
