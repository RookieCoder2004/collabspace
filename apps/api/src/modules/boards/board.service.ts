import { prisma } from '../../config/database';
import { AppError } from '../../lib/AppError';
import type { CreateBoardDto, CreateListDto, UpdateListDto, CreateCardDto, UpdateCardDto, MoveCardDto } from './board.schema';

const assigneeSelect = { select: { id: true, name: true, avatarUrl: true } };

async function assertMember(workspaceId: string, userId: string) {
  const m = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
  });
  if (!m) throw AppError.forbidden('Not a workspace member');
}

// ─── Boards ──────────────────────────────────────────────────────────

export async function listBoards(workspaceId: string, userId: string) {
  await assertMember(workspaceId, userId);
  return prisma.board.findMany({
    where: { workspaceId },
    orderBy: { createdAt: 'asc' },
  });
}

export async function getBoardWithLists(boardId: string, userId: string) {
  const board = await prisma.board.findUniqueOrThrow({
    where: { id: boardId },
    include: {
      lists: {
        where: {},
        orderBy: { position: 'asc' },
        include: {
          cards: {
            where: { isArchived: false },
            orderBy: { position: 'asc' },
            include: { assignees: { include: { user: assigneeSelect } } },
          },
        },
      },
    },
  });
  await assertMember(board.workspaceId, userId);
  return board;
}

export async function createBoard(workspaceId: string, dto: CreateBoardDto, userId: string) {
  await assertMember(workspaceId, userId);
  return prisma.board.create({
    data: { ...dto, workspaceId, createdById: userId },
  });
}

export async function deleteBoard(boardId: string, userId: string) {
  const board = await prisma.board.findUniqueOrThrow({ where: { id: boardId } });
  await assertMember(board.workspaceId, userId);
  await prisma.board.delete({ where: { id: boardId } });
}

// ─── Lists ───────────────────────────────────────────────────────────

export async function createList(boardId: string, dto: CreateListDto, userId: string) {
  const board = await prisma.board.findUniqueOrThrow({ where: { id: boardId } });
  await assertMember(board.workspaceId, userId);

  const last = await prisma.list.findFirst({ where: { boardId }, orderBy: { position: 'desc' } });
  return prisma.list.create({
    data: { boardId, name: dto.name, position: last ? last.position + 1 : 0 },
  });
}

export async function updateList(listId: string, dto: UpdateListDto, userId: string) {
  const list = await prisma.list.findUniqueOrThrow({ where: { id: listId }, include: { board: true } });
  await assertMember(list.board.workspaceId, userId);
  return prisma.list.update({ where: { id: listId }, data: dto });
}

export async function deleteList(listId: string, userId: string) {
  const list = await prisma.list.findUniqueOrThrow({ where: { id: listId }, include: { board: true } });
  await assertMember(list.board.workspaceId, userId);
  await prisma.list.delete({ where: { id: listId } });
}

// ─── Cards ───────────────────────────────────────────────────────────

export async function createCard(listId: string, dto: CreateCardDto, userId: string) {
  const list = await prisma.list.findUniqueOrThrow({ where: { id: listId }, include: { board: true } });
  await assertMember(list.board.workspaceId, userId);

  const last = await prisma.card.findFirst({ where: { listId, isArchived: false }, orderBy: { position: 'desc' } });
  const { assigneeIds, dueDate, ...rest } = dto;

  return prisma.card.create({
    data: {
      ...rest,
      listId,
      createdById: userId,
      position: last ? last.position + 1 : 0,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      assignees: assigneeIds?.length
        ? { create: assigneeIds.map((uid) => ({ userId: uid })) }
        : undefined,
    },
    include: { assignees: { include: { user: assigneeSelect } } },
  });
}

export async function updateCard(cardId: string, dto: UpdateCardDto, userId: string) {
  const card = await prisma.card.findUniqueOrThrow({
    where: { id: cardId },
    include: { list: { include: { board: true } } },
  });
  await assertMember(card.list.board.workspaceId, userId);

  const { assigneeIds, dueDate, ...rest } = dto;

  if (assigneeIds !== undefined) {
    await prisma.cardAssignee.deleteMany({ where: { cardId } });
    if (assigneeIds.length) {
      await prisma.cardAssignee.createMany({
        data: assigneeIds.map((uid) => ({ cardId, userId: uid })),
        skipDuplicates: true,
      });
    }
  }

  return prisma.card.update({
    where: { id: cardId },
    data: {
      ...rest,
      dueDate: dueDate !== undefined ? (dueDate ? new Date(dueDate) : null) : undefined,
    },
    include: { assignees: { include: { user: assigneeSelect } } },
  });
}

export async function moveCard(cardId: string, dto: MoveCardDto, userId: string) {
  const card = await prisma.card.findUniqueOrThrow({
    where: { id: cardId },
    include: { list: { include: { board: true } } },
  });
  await assertMember(card.list.board.workspaceId, userId);

  // Reorder cards in the destination list to make room
  await prisma.card.updateMany({
    where: { listId: dto.listId, position: { gte: dto.position }, isArchived: false, id: { not: cardId } },
    data: { position: { increment: 1 } },
  });

  return prisma.card.update({
    where: { id: cardId },
    data: { listId: dto.listId, position: dto.position },
    include: { assignees: { include: { user: assigneeSelect } } },
  });
}

export async function archiveCard(cardId: string, userId: string) {
  const card = await prisma.card.findUniqueOrThrow({
    where: { id: cardId },
    include: { list: { include: { board: true } } },
  });
  await assertMember(card.list.board.workspaceId, userId);
  return prisma.card.update({ where: { id: cardId }, data: { isArchived: true } });
}
