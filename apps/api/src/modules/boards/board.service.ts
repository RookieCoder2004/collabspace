import { prisma } from '../../config/database';
import { AppError } from '../../lib/AppError';
import type { CreateBoardDto, UpdateBoardDto, CreateListDto, UpdateListDto, CreateCardDto, UpdateCardDto, MoveCardDto, CreateCommentDto } from './board.schema';

const assigneeSelect = { select: { id: true, name: true, avatarUrl: true } };
const cardInclude = {
  assignees: { include: { user: assigneeSelect } },
  _count: { select: { comments: true } },
};

function normalizeCard<T extends { assignees: { user: { id: string; name: string; avatarUrl: string | null } }[]; _count: { comments: number } }>(card: T) {
  const { assignees, _count, ...rest } = card;
  return { ...rest, assignees: assignees.map(({ user }) => user), commentCount: _count.comments };
}

async function assertMember(workspaceId: string, userId: string) {
  const m = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
  });
  if (!m) throw AppError.forbidden('Not a workspace member');
}

async function assertAssigneesInWorkspace(workspaceId: string, assigneeIds: string[] | undefined) {
  if (!assigneeIds?.length) return;
  const count = await prisma.workspaceMember.count({ where: { workspaceId, userId: { in: assigneeIds } } });
  if (count !== new Set(assigneeIds).size) throw AppError.badRequest('All assignees must be workspace members');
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
            include: cardInclude,
          },
        },
      },
    },
  });
  await assertMember(board.workspaceId, userId);
  return { ...board, lists: board.lists.map((list) => ({ ...list, cards: list.cards.map(normalizeCard) })) };
}

export async function createBoard(workspaceId: string, dto: CreateBoardDto, userId: string) {
  await assertMember(workspaceId, userId);
  return prisma.board.create({
    data: { ...dto, workspaceId, createdById: userId },
  });
}

export async function updateBoard(boardId: string, dto: UpdateBoardDto, userId: string) {
  const board = await prisma.board.findUniqueOrThrow({ where: { id: boardId } });
  await assertMember(board.workspaceId, userId);
  return prisma.board.update({ where: { id: boardId }, data: dto });
}

export async function deleteBoard(boardId: string, userId: string) {
  const board = await prisma.board.findUniqueOrThrow({ where: { id: boardId } });
  await assertMember(board.workspaceId, userId);
  await prisma.board.delete({ where: { id: boardId } });
  return { workspaceId: board.workspaceId };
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
  return { boardId: list.boardId };
}

export async function getListBoardId(listId: string, userId: string) {
  const list = await prisma.list.findUniqueOrThrow({ where: { id: listId }, include: { board: true } });
  await assertMember(list.board.workspaceId, userId);
  return { boardId: list.boardId };
}

// ─── Cards ───────────────────────────────────────────────────────────

export async function createCard(listId: string, dto: CreateCardDto, userId: string) {
  const list = await prisma.list.findUniqueOrThrow({ where: { id: listId }, include: { board: true } });
  await assertMember(list.board.workspaceId, userId);

  const last = await prisma.card.findFirst({ where: { listId, isArchived: false }, orderBy: { position: 'desc' } });
  const { assigneeIds, dueDate, ...rest } = dto;
  await assertAssigneesInWorkspace(list.board.workspaceId, assigneeIds);

  const card = await prisma.card.create({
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
    include: cardInclude,
  });
  return normalizeCard(card);
}

export async function updateCard(cardId: string, dto: UpdateCardDto, userId: string) {
  const card = await prisma.card.findUniqueOrThrow({
    where: { id: cardId },
    include: { list: { include: { board: true } } },
  });
  await assertMember(card.list.board.workspaceId, userId);

  const { assigneeIds, dueDate, ...rest } = dto;
  await assertAssigneesInWorkspace(card.list.board.workspaceId, assigneeIds);

  if (assigneeIds !== undefined) {
    await prisma.cardAssignee.deleteMany({ where: { cardId } });
    if (assigneeIds.length) {
      await prisma.cardAssignee.createMany({
        data: assigneeIds.map((uid) => ({ cardId, userId: uid })),
        skipDuplicates: true,
      });
    }
  }

  const updated = await prisma.card.update({
    where: { id: cardId },
    data: {
      ...rest,
      dueDate: dueDate !== undefined ? (dueDate ? new Date(dueDate) : null) : undefined,
    },
    include: cardInclude,
  });
  return normalizeCard(updated);
}

export async function moveCard(cardId: string, dto: MoveCardDto, userId: string) {
  const card = await prisma.card.findUniqueOrThrow({
    where: { id: cardId },
    include: { list: { include: { board: true } } },
  });
  await assertMember(card.list.board.workspaceId, userId);
  const destination = await prisma.list.findUniqueOrThrow({ where: { id: dto.listId }, include: { board: true } });
  if (destination.board.workspaceId !== card.list.board.workspaceId) {
    throw AppError.badRequest('Cards can only move within the same workspace');
  }

  // Reorder cards in the destination list to make room
  await prisma.card.updateMany({
    where: { listId: dto.listId, position: { gte: dto.position }, isArchived: false, id: { not: cardId } },
    data: { position: { increment: 1 } },
  });

  const moved = await prisma.card.update({
    where: { id: cardId },
    data: { listId: dto.listId, position: dto.position },
    include: cardInclude,
  });
  return normalizeCard(moved);
}

export async function archiveCard(cardId: string, userId: string) {
  const card = await prisma.card.findUniqueOrThrow({
    where: { id: cardId },
    include: { list: { include: { board: true } } },
  });
  await assertMember(card.list.board.workspaceId, userId);
  return prisma.card.update({ where: { id: cardId }, data: { isArchived: true } });
}

export async function getCardBoardId(cardId: string, userId: string) {
  const card = await prisma.card.findUniqueOrThrow({ where: { id: cardId }, include: { list: { include: { board: true } } } });
  await assertMember(card.list.board.workspaceId, userId);
  return { boardId: card.list.boardId };
}

export async function listCardComments(cardId: string, userId: string) {
  const card = await prisma.card.findUniqueOrThrow({ where: { id: cardId }, include: { list: { include: { board: true } } } });
  await assertMember(card.list.board.workspaceId, userId);
  return prisma.cardComment.findMany({
    where: { cardId },
    include: { author: { select: { id: true, name: true, avatarUrl: true } } },
    orderBy: { createdAt: 'asc' },
  });
}

export async function createCardComment(cardId: string, dto: CreateCommentDto, userId: string) {
  const card = await prisma.card.findUniqueOrThrow({ where: { id: cardId }, include: { list: { include: { board: true } } } });
  await assertMember(card.list.board.workspaceId, userId);
  return prisma.cardComment.create({
    data: { cardId, authorId: userId, content: dto.content },
    include: { author: { select: { id: true, name: true, avatarUrl: true } } },
  });
}
