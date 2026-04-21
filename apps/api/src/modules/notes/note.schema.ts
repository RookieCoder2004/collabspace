// ─── schema ──────────────────────────────────────────────────────────
import { z } from 'zod';

export const createNoteSchema = z.object({
  title:   z.string().min(1).max(255).default('Untitled'),
  content: z.string().default(''),
});

export const updateNoteSchema = z.object({
  title:   z.string().min(1).max(255).optional(),
  content: z.string().optional(),
});

export type CreateNoteDto = z.infer<typeof createNoteSchema>;
export type UpdateNoteDto = z.infer<typeof updateNoteSchema>;
