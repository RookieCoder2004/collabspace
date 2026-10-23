import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { verifyAccessToken } from '../lib/jwt';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { prisma } from '../config/database';
import { setSocketServer } from './broadcast';

interface AuthSocket extends Socket {
  userId: string;
  userName: string;
}

export function initSocket(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: { origin: env.FRONTEND_URL, credentials: true },
    transports: ['websocket', 'polling'],
  });
  setSocketServer(io);

  // ─── Auth handshake ───────────────────────────────────────────────
  io.use((socket: any, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Missing token'));
    try {
      const payload = verifyAccessToken(token);
      socket.userId   = payload.sub;
      socket.userName = payload.email;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  // ─── Connection ───────────────────────────────────────────────────
  io.on('connection', (rawSocket: Socket) => {
    const socket = rawSocket as AuthSocket;
    logger.debug({ userId: socket.userId }, 'socket connected');

    // Join a workspace room — broadcast presence
    socket.on('workspace:join', async (workspaceId: string) => {
      const membership = await prisma.workspaceMember.findUnique({ where: { workspaceId_userId: { workspaceId, userId: socket.userId } } });
      if (!membership) return;
      socket.join(`ws:${workspaceId}`);
      socket.to(`ws:${workspaceId}`).emit('presence:join', {
        userId: socket.userId,
        userName: socket.userName,
        workspaceId,
      });
    });

    socket.on('workspace:leave', (workspaceId: string) => {
      socket.leave(`ws:${workspaceId}`);
      socket.to(`ws:${workspaceId}`).emit('presence:leave', {
        userId: socket.userId,
        workspaceId,
      });
    });

    // Note room — collaborative editing
    socket.on('note:join', async (noteId: string) => {
      const note = await prisma.note.findUnique({ where: { id: noteId }, select: { workspaceId: true } });
      if (!note) return;
      const membership = await prisma.workspaceMember.findUnique({ where: { workspaceId_userId: { workspaceId: note.workspaceId, userId: socket.userId } } });
      if (!membership) return;
      socket.join(`note:${noteId}`);
    });

    socket.on('note:leave', (noteId: string) => {
      socket.leave(`note:${noteId}`);
    });

    socket.on('note:update', (payload: { noteId: string; title: string; content: string; workspaceId: string }) => {
      // Broadcast to everyone in the note room except sender
      socket.to(`note:${payload.noteId}`).emit('note:updated', {
        ...payload,
        updatedBy: socket.userId,
      });
    });

    socket.on('note:typing', (payload: { noteId: string }) => {
      socket.to(`note:${payload.noteId}`).emit('note:typing', {
        noteId: payload.noteId,
        userId: socket.userId,
        userName: socket.userName,
      });
    });

    // Board room — card moves, updates
    socket.on('board:join', async (boardId: string) => {
      const board = await prisma.board.findUnique({ where: { id: boardId }, select: { workspaceId: true } });
      if (!board) return;
      const membership = await prisma.workspaceMember.findUnique({ where: { workspaceId_userId: { workspaceId: board.workspaceId, userId: socket.userId } } });
      if (!membership) return;
      socket.join(`board:${boardId}`);
    });

    socket.on('board:leave', (boardId: string) => {
      socket.leave(`board:${boardId}`);
    });

    socket.on('card:move', (payload: { cardId: string; fromListId: string; toListId: string; position: number; boardId: string }) => {
      socket.to(`board:${payload.boardId}`).emit('card:moved', {
        ...payload,
        movedBy: socket.userId,
      });
    });

    socket.on('card:update', (payload: { card: object; boardId: string }) => {
      socket.to(`board:${payload.boardId}`).emit('card:updated', payload);
    });

    socket.on('disconnect', () => {
      logger.debug({ userId: socket.userId }, 'socket disconnected');
    });
  });

  return io;
}
