import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { AppError } from '../lib/AppError';
import { WorkspaceRole } from '@prisma/client';

/** Attaches membership to req and checks minimum role */
export function authorizeWorkspace(minimumRole: WorkspaceRole = WorkspaceRole.MEMBER) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const workspaceId = req.params.workspaceId;
    if (!workspaceId) return next(AppError.badRequest('workspaceId param required'));

    const member = await prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId: req.user.id } },
    });

    if (!member) return next(AppError.forbidden('Not a member of this workspace'));

    if (minimumRole === WorkspaceRole.ADMIN && member.role !== WorkspaceRole.ADMIN) {
      return next(AppError.forbidden('Admin role required'));
    }

    next();
  };
}
