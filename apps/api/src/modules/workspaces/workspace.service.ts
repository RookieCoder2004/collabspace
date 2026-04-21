import { prisma } from '../../config/database';
import { AppError } from '../../lib/AppError';
import type { CreateWorkspaceDto, InviteMemberDto } from './workspace.schema';
import { WorkspaceRole } from '@prisma/client';

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

async function uniqueSlug(base: string): Promise<string> {
  let slug = slugify(base);
  let i = 1;
  while (await prisma.workspace.findUnique({ where: { slug } })) {
    slug = `${slugify(base)}-${i++}`;
  }
  return slug;
}

const memberSelect = {
  id: true, workspaceId: true, userId: true, role: true, joinedAt: true,
  user: { select: { id: true, name: true, email: true, avatarUrl: true } },
};

export async function listForUser(userId: string) {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    include: { workspace: true },
    orderBy: { joinedAt: 'asc' },
  });
  return memberships.map((m) => ({ ...m.workspace, role: m.role }));
}

export async function getById(workspaceId: string, userId: string) {
  const member = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
  });
  if (!member) throw AppError.forbidden('Not a member of this workspace');

  return prisma.workspace.findUniqueOrThrow({
    where: { id: workspaceId },
    include: { members: { select: memberSelect } },
  });
}

export async function create(dto: CreateWorkspaceDto, userId: string) {
  const slug = await uniqueSlug(dto.name);
  return prisma.workspace.create({
    data: {
      name: dto.name,
      slug,
      description: dto.description,
      createdById: userId,
      members: { create: { userId, role: WorkspaceRole.ADMIN } },
    },
    include: { members: { select: memberSelect } },
  });
}

export async function inviteMember(workspaceId: string, dto: InviteMemberDto, actorId: string) {
  const actor = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: actorId } },
  });
  if (!actor || actor.role !== WorkspaceRole.ADMIN) {
    throw AppError.forbidden('Only admins can invite members');
  }

  const invitee = await prisma.user.findUnique({ where: { email: dto.email } });
  if (!invitee) throw AppError.notFound('User with that email');

  const existing = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: invitee.id } },
  });
  if (existing) throw AppError.conflict('User is already a member');

  return prisma.workspaceMember.create({
    data: { workspaceId, userId: invitee.id, role: dto.role as WorkspaceRole },
    select: memberSelect,
  });
}

export async function removeMember(workspaceId: string, targetUserId: string, actorId: string) {
  if (targetUserId === actorId) throw AppError.badRequest('Cannot remove yourself');

  const actor = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: actorId } },
  });
  if (!actor || actor.role !== WorkspaceRole.ADMIN) {
    throw AppError.forbidden('Only admins can remove members');
  }

  await prisma.workspaceMember.delete({
    where: { workspaceId_userId: { workspaceId, userId: targetUserId } },
  });
}

export async function deleteWorkspace(workspaceId: string, userId: string) {
  const workspace = await prisma.workspace.findUniqueOrThrow({ where: { id: workspaceId } });
  if (workspace.createdById !== userId) throw AppError.forbidden('Only the owner can delete this workspace');
  await prisma.workspace.delete({ where: { id: workspaceId } });
}
