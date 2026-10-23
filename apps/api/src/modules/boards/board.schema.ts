import { z } from 'zod';

export const createBoardSchema = z.object({
  name:        z.string().min(1).max(120),
  description: z.string().max(300).optional(),
});

export const updateBoardSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  description: z.string().max(300).nullable().optional(),
});

export const createListSchema = z.object({
  name: z.string().min(1).max(120),
});

export const updateListSchema = z.object({
  name:     z.string().min(1).max(120).optional(),
  position: z.number().int().min(0).optional(),
});

export const createCardSchema = z.object({
  title:       z.string().min(1).max(255),
  description: z.string().optional(),
  dueDate:     z.string().datetime().optional(),
  assigneeIds: z.array(z.string().uuid()).optional(),
});

export const updateCardSchema = z.object({
  title:       z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  dueDate:     z.string().datetime().nullable().optional(),
  assigneeIds: z.array(z.string().uuid()).optional(),
});

export const moveCardSchema = z.object({
  listId:   z.string().uuid(),
  position: z.number().int().min(0),
});

export const createCommentSchema = z.object({
  content: z.string().trim().min(1).max(4000),
});

export type CreateBoardDto = z.infer<typeof createBoardSchema>;
export type UpdateBoardDto = z.infer<typeof updateBoardSchema>;
export type CreateListDto  = z.infer<typeof createListSchema>;
export type UpdateListDto  = z.infer<typeof updateListSchema>;
export type CreateCardDto  = z.infer<typeof createCardSchema>;
export type UpdateCardDto  = z.infer<typeof updateCardSchema>;
export type MoveCardDto    = z.infer<typeof moveCardSchema>;
export type CreateCommentDto = z.infer<typeof createCommentSchema>;
