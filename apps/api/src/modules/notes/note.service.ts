import { prisma } from '../../config/database';
import { AppError } from '../../lib/AppError';
import type { CreateNoteDto, UpdateNoteDto } from './note.schema';

const authorSelect = { select: { id: true, name: true, avatarUrl: true } };

async function assertMember(workspaceId: string, userId: string) {
  const m = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
  });
  if (!m) throw AppError.forbidden('Not a workspace member');
}

export async function list(workspaceId: string, userId: string) {
  await assertMember(workspaceId, userId);
  return prisma.note.findMany({
    where: { workspaceId, isArchived: false },
    include: { author: authorSelect },
    orderBy: { updatedAt: 'desc' },
  });
}

export async function getById(noteId: string, userId: string) {
  const note = await prisma.note.findUniqueOrThrow({ where: { id: noteId }, include: { author: authorSelect } });
  await assertMember(note.workspaceId, userId);
  return note;
}

export async function create(workspaceId: string, dto: CreateNoteDto, userId: string) {
  await assertMember(workspaceId, userId);
  return prisma.note.create({
    data: { ...dto, workspaceId, authorId: userId },
    include: { author: authorSelect },
  });
}

export async function update(noteId: string, dto: UpdateNoteDto, userId: string) {
  const note = await prisma.note.findUniqueOrThrow({ where: { id: noteId } });
  await assertMember(note.workspaceId, userId);
  return prisma.note.update({
    where: { id: noteId },
    data: dto,
    include: { author: authorSelect },
  });
}

export async function archive(noteId: string, userId: string) {
  const note = await prisma.note.findUniqueOrThrow({ where: { id: noteId } });
  await assertMember(note.workspaceId, userId);
  return prisma.note.update({ where: { id: noteId }, data: { isArchived: true } });
}

export async function remove(noteId: string, userId: string) {
  const note = await prisma.note.findUniqueOrThrow({ where: { id: noteId } });
  if (note.authorId !== userId) throw AppError.forbidden('Only the author can delete this note');
  await prisma.note.delete({ where: { id: noteId } });
}
