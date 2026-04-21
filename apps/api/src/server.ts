import 'dotenv/config';
import http from 'http';
import { createApp } from './app';
import { initSocket } from './socket';
import { env } from './config/env';
import { logger } from './config/logger';
import { prisma } from './config/database';

async function bootstrap() {
  const app        = createApp();
  const httpServer = http.createServer(app);
  initSocket(httpServer);

  httpServer.listen(env.PORT, () => {
    logger.info(`🚀 API server running on port ${env.PORT}`);
    logger.info(`   ENV: ${env.NODE_ENV}`);
  });

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    logger.info(`${signal} received — shutting down`);
    await prisma.$disconnect();
    httpServer.close(() => process.exit(0));
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT',  () => shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
