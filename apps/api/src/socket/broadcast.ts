import type { Server } from 'socket.io';

let io: Server | null = null;

export function setSocketServer(server: Server) {
  io = server;
}

export function broadcastBoardChanged(boardId: string, changedBy: string) {
  io?.to(`board:${boardId}`).emit('board:changed', { boardId, changedBy });
}

export function broadcastWorkspaceChanged(workspaceId: string, changedBy: string) {
  io?.to(`ws:${workspaceId}`).emit('workspace:changed', { workspaceId, changedBy });
}
