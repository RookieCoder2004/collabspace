import { Request, Response, NextFunction } from 'express';
import * as svc from './note.service';
import { broadcastWorkspaceChanged } from '../../socket/broadcast';

export async function list(req: Request, res: Response, next: NextFunction) {
  try { res.json(await svc.list(req.params.workspaceId, req.user.id)); } catch (e) { next(e); }
}
export async function get(req: Request, res: Response, next: NextFunction) {
  try { res.json(await svc.getById(req.params.noteId, req.user.id)); } catch (e) { next(e); }
}
export async function create(req: Request, res: Response, next: NextFunction) {
  try { res.status(201).json(await svc.create(req.params.workspaceId, req.body, req.user.id)); broadcastWorkspaceChanged(req.params.workspaceId, req.user.id); } catch (e) { next(e); }
}
export async function update(req: Request, res: Response, next: NextFunction) {
  try { const note = await svc.update(req.params.noteId, req.body, req.user.id); res.json(note); broadcastWorkspaceChanged(note.workspaceId, req.user.id); } catch (e) { next(e); }
}
export async function archive(req: Request, res: Response, next: NextFunction) {
  try { const note = await svc.archive(req.params.noteId, req.user.id); res.json(note); broadcastWorkspaceChanged(note.workspaceId, req.user.id); } catch (e) { next(e); }
}
export async function remove(req: Request, res: Response, next: NextFunction) {
  try { await svc.remove(req.params.noteId, req.user.id); res.status(204).send(); broadcastWorkspaceChanged(req.params.workspaceId, req.user.id); } catch (e) { next(e); }
}
