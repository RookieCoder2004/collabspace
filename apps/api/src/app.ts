import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import authRoutes      from './modules/auth/auth.routes';
import workspaceRoutes from './modules/workspaces/workspace.routes';
import noteRoutes      from './modules/notes/note.routes';
import boardRoutes     from './modules/boards/board.routes';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  app.use('/api/auth',                              authRoutes);
  app.use('/api/workspaces',                        workspaceRoutes);
  app.use('/api/workspaces/:workspaceId/notes',     noteRoutes);
  app.use('/api/workspaces/:workspaceId/boards',    boardRoutes);

  app.use(errorHandler);

  return app;
}
