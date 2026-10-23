import { Request, Response, NextFunction } from 'express';
import * as svc from './workspace.service';
import { broadcastWorkspaceChanged } from '../../socket/broadcast';

export async function list(req: Request, res: Response, next: NextFunction) {
  try { res.json(await svc.listForUser(req.user.id)); } catch (e) { next(e); }
}

export async function get(req: Request, res: Response, next: NextFunction) {
  try { res.json(await svc.getById(req.params.workspaceId, req.user.id)); } catch (e) { next(e); }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try { const workspace = await svc.create(req.body, req.user.id); res.status(201).json(workspace); broadcastWorkspaceChanged(workspace.id, req.user.id); } catch (e) { next(e); }
}

export async function invite(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json(await svc.inviteMember(req.params.workspaceId, req.body, req.user.id));
    broadcastWorkspaceChanged(req.params.workspaceId, req.user.id);
  } catch (e) { next(e); }
}

export async function removeMember(req: Request, res: Response, next: NextFunction) {
  try {
    await svc.removeMember(req.params.workspaceId, req.params.userId, req.user.id);
    res.status(204).send();
    broadcastWorkspaceChanged(req.params.workspaceId, req.user.id);
  } catch (e) { next(e); }
}

export async function deleteWorkspace(req: Request, res: Response, next: NextFunction) {
  try {
    await svc.deleteWorkspace(req.params.workspaceId, req.user.id);
    res.status(204).send();
  } catch (e) { next(e); }
}
