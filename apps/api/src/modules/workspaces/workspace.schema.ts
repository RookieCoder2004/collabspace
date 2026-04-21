// ─── schema ──────────────────────────────────────────────────────────
import { z } from 'zod';

export const createWorkspaceSchema = z.object({
  name:        z.string().min(2).max(80),
  description: z.string().max(300).optional(),
});

export const inviteMemberSchema = z.object({
  email: z.string().email(),
  role:  z.enum(['ADMIN', 'MEMBER']).default('MEMBER'),
});

export const updateRoleSchema = z.object({
  role: z.enum(['ADMIN', 'MEMBER']),
});

export type CreateWorkspaceDto = z.infer<typeof createWorkspaceSchema>;
export type InviteMemberDto    = z.infer<typeof inviteMemberSchema>;
