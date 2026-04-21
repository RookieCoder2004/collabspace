import { Request, Response, NextFunction } from 'express';
import * as svc from './board.service';

// ─── Boards ──────────────────────────────────────────────────────────
export async function listBoards(req: Request, res: Response, next: NextFunction) {
  try { res.json(await svc.listBoards(req.params.workspaceId, req.user.id)); } catch (e) { next(e); }
}
export async function getBoard(req: Request, res: Response, next: NextFunction) {
  try { res.json(await svc.getBoardWithLists(req.params.boardId, req.user.id)); } catch (e) { next(e); }
}
export async function createBoard(req: Request, res: Response, next: NextFunction) {
  try { res.status(201).json(await svc.createBoard(req.params.workspaceId, req.body, req.user.id)); } catch (e) { next(e); }
}
export async function deleteBoard(req: Request, res: Response, next: NextFunction) {
  try { await svc.deleteBoard(req.params.boardId, req.user.id); res.status(204).send(); } catch (e) { next(e); }
}

// ─── Lists ───────────────────────────────────────────────────────────
export async function createList(req: Request, res: Response, next: NextFunction) {
  try { res.status(201).json(await svc.createList(req.params.boardId, req.body, req.user.id)); } catch (e) { next(e); }
}
export async function updateList(req: Request, res: Response, next: NextFunction) {
  try { res.json(await svc.updateList(req.params.listId, req.body, req.user.id)); } catch (e) { next(e); }
}
export async function deleteList(req: Request, res: Response, next: NextFunction) {
  try { await svc.deleteList(req.params.listId, req.user.id); res.status(204).send(); } catch (e) { next(e); }
}

// ─── Cards ───────────────────────────────────────────────────────────
export async function createCard(req: Request, res: Response, next: NextFunction) {
  try { res.status(201).json(await svc.createCard(req.params.listId, req.body, req.user.id)); } catch (e) { next(e); }
}
export async function updateCard(req: Request, res: Response, next: NextFunction) {
  try { res.json(await svc.updateCard(req.params.cardId, req.body, req.user.id)); } catch (e) { next(e); }
}
export async function moveCard(req: Request, res: Response, next: NextFunction) {
  try { res.json(await svc.moveCard(req.params.cardId, req.body, req.user.id)); } catch (e) { next(e); }
}
export async function archiveCard(req: Request, res: Response, next: NextFunction) {
  try { res.json(await svc.archiveCard(req.params.cardId, req.user.id)); } catch (e) { next(e); }
}
