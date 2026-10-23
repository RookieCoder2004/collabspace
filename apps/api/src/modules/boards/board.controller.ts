import { Request, Response, NextFunction } from 'express';
import * as svc from './board.service';
import { broadcastBoardChanged, broadcastWorkspaceChanged } from '../../socket/broadcast';

// ─── Boards ──────────────────────────────────────────────────────────
export async function listBoards(req: Request, res: Response, next: NextFunction) {
  try { res.json(await svc.listBoards(req.params.workspaceId, req.user.id)); } catch (e) { next(e); }
}
export async function getBoard(req: Request, res: Response, next: NextFunction) {
  try { res.json(await svc.getBoardWithLists(req.params.boardId, req.user.id)); } catch (e) { next(e); }
}
export async function createBoard(req: Request, res: Response, next: NextFunction) {
  try { res.status(201).json(await svc.createBoard(req.params.workspaceId, req.body, req.user.id)); broadcastWorkspaceChanged(req.params.workspaceId, req.user.id); } catch (e) { next(e); }
}
export async function updateBoard(req: Request, res: Response, next: NextFunction) {
  try { const board = await svc.updateBoard(req.params.boardId, req.body, req.user.id); res.json(board); broadcastBoardChanged(board.id, req.user.id); } catch (e) { next(e); }
}
export async function deleteBoard(req: Request, res: Response, next: NextFunction) {
  try { const board = await svc.deleteBoard(req.params.boardId, req.user.id); res.status(204).send(); broadcastWorkspaceChanged(board.workspaceId, req.user.id); } catch (e) { next(e); }
}

// ─── Lists ───────────────────────────────────────────────────────────
export async function createList(req: Request, res: Response, next: NextFunction) {
  try { res.status(201).json(await svc.createList(req.params.boardId, req.body, req.user.id)); broadcastBoardChanged(req.params.boardId, req.user.id); } catch (e) { next(e); }
}
export async function updateList(req: Request, res: Response, next: NextFunction) {
  try { const list = await svc.updateList(req.params.listId, req.body, req.user.id); res.json(list); broadcastBoardChanged(list.boardId, req.user.id); } catch (e) { next(e); }
}
export async function deleteList(req: Request, res: Response, next: NextFunction) {
  try { const list = await svc.deleteList(req.params.listId, req.user.id); res.status(204).send(); broadcastBoardChanged(list.boardId, req.user.id); } catch (e) { next(e); }
}

// ─── Cards ───────────────────────────────────────────────────────────
export async function createCard(req: Request, res: Response, next: NextFunction) {
  try { const card = await svc.createCard(req.params.listId, req.body, req.user.id); res.status(201).json(card); const list = await svc.getListBoardId(req.params.listId, req.user.id); broadcastBoardChanged(list.boardId, req.user.id); } catch (e) { next(e); }
}
export async function updateCard(req: Request, res: Response, next: NextFunction) {
  try { const card = await svc.updateCard(req.params.cardId, req.body, req.user.id); res.json(card); const board = await svc.getCardBoardId(req.params.cardId, req.user.id); broadcastBoardChanged(board.boardId, req.user.id); } catch (e) { next(e); }
}
export async function moveCard(req: Request, res: Response, next: NextFunction) {
  try { const card = await svc.moveCard(req.params.cardId, req.body, req.user.id); res.json(card); const board = await svc.getCardBoardId(req.params.cardId, req.user.id); broadcastBoardChanged(board.boardId, req.user.id); } catch (e) { next(e); }
}
export async function archiveCard(req: Request, res: Response, next: NextFunction) {
  try { const card = await svc.archiveCard(req.params.cardId, req.user.id); res.json(card); const board = await svc.getCardBoardId(req.params.cardId, req.user.id); broadcastBoardChanged(board.boardId, req.user.id); } catch (e) { next(e); }
}

export async function listComments(req: Request, res: Response, next: NextFunction) {
  try { res.json(await svc.listCardComments(req.params.cardId, req.user.id)); } catch (e) { next(e); }
}
export async function createComment(req: Request, res: Response, next: NextFunction) {
  try { const comment = await svc.createCardComment(req.params.cardId, req.body, req.user.id); res.status(201).json(comment); const board = await svc.getCardBoardId(req.params.cardId, req.user.id); broadcastBoardChanged(board.boardId, req.user.id); } catch (e) { next(e); }
}
