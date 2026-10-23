import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import {
  createBoardSchema, updateBoardSchema, createListSchema, updateListSchema,
  createCardSchema, updateCardSchema, moveCardSchema, createCommentSchema,
} from './board.schema';
import * as ctrl from './board.controller';

const router = Router({ mergeParams: true });
router.use(authenticate);

// Boards
router.get('/',             ctrl.listBoards);
router.post('/', validate(createBoardSchema), ctrl.createBoard);
router.get('/:boardId',     ctrl.getBoard);
router.patch('/:boardId', validate(updateBoardSchema), ctrl.updateBoard);
router.delete('/:boardId',  ctrl.deleteBoard);

// Lists (nested under board)
router.post('/:boardId/lists', validate(createListSchema), ctrl.createList);
router.patch('/lists/:listId', validate(updateListSchema), ctrl.updateList);
router.delete('/lists/:listId', ctrl.deleteList);

// Cards (nested under list)
router.post('/lists/:listId/cards', validate(createCardSchema), ctrl.createCard);
router.patch('/cards/:cardId',      validate(updateCardSchema), ctrl.updateCard);
router.patch('/cards/:cardId/move', validate(moveCardSchema),   ctrl.moveCard);
router.patch('/cards/:cardId/archive', ctrl.archiveCard);
router.get('/cards/:cardId/comments', ctrl.listComments);
router.post('/cards/:cardId/comments', validate(createCommentSchema), ctrl.createComment);

export default router;
