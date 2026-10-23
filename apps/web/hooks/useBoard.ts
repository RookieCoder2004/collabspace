'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { get, post, patch, del } from '@/lib/api';
import { getSocket, joinSocketRoom } from '@/lib/socket';
import type { Board, BoardWithLists, Card } from '@collabspace/types';

export const BOARD_KEYS = {
  list:   (wsId: string)  => ['boards', wsId] as const,
  detail: (id: string)    => ['boards', 'detail', id] as const,
  comments: (cardId: string) => ['cards', cardId, 'comments'] as const,
};

export interface CardComment {
  id: string;
  cardId: string;
  content: string;
  createdAt: string;
  author: { id: string; name: string; avatarUrl: string | null };
}

export function useBoards(workspaceId: string) {
  return useQuery({
    queryKey: BOARD_KEYS.list(workspaceId),
    queryFn:  () => get<Board[]>(`workspaces/${workspaceId}/boards`),
    enabled:  !!workspaceId,
  });
}

export function useBoard(workspaceId: string, boardId: string) {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: BOARD_KEYS.detail(boardId),
    queryFn:  () => get<BoardWithLists>(`workspaces/${workspaceId}/boards/${boardId}`),
    enabled:  !!boardId,
  });

  // Real-time board sync
  useEffect(() => {
    if (!boardId) return;
    const socket = getSocket();
    const leaveRoom = joinSocketRoom('board:join', 'board:leave', boardId);
    const onBoardChanged = (payload: { boardId: string }) => {
      if (payload.boardId === boardId) {
        qc.invalidateQueries({ queryKey: BOARD_KEYS.detail(boardId) });
          qc.invalidateQueries({ queryKey: BOARD_KEYS.list(workspaceId) });
        qc.invalidateQueries({ queryKey: ['cards'] });
      }
    };
    const onWorkspaceChanged = () => qc.invalidateQueries({ queryKey: BOARD_KEYS.list(workspaceId) });
    socket.on('board:changed', onBoardChanged);
    socket.on('workspace:changed', onWorkspaceChanged);

    return () => {
      leaveRoom();
      socket.off('board:changed', onBoardChanged);
      socket.off('workspace:changed', onWorkspaceChanged);
    };
  }, [boardId, workspaceId, qc]);

  return query;
}

export function useCreateBoard(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; description?: string }) =>
      post<Board>(`workspaces/${workspaceId}/boards`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: BOARD_KEYS.list(workspaceId) }),
  });
}

export function useUpdateBoard(workspaceId: string, boardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name?: string; description?: string | null }) =>
      patch<Board>(`workspaces/${workspaceId}/boards/${boardId}`, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: BOARD_KEYS.list(workspaceId) });
      qc.invalidateQueries({ queryKey: BOARD_KEYS.detail(boardId) });
    },
  });
}

export function useDeleteBoard(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (boardId: string) => del(`workspaces/${workspaceId}/boards/${boardId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: BOARD_KEYS.list(workspaceId) }),
  });
}

export function useCreateList(workspaceId: string, boardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ name, targetBoardId }: { name: string; targetBoardId?: string }) =>
      post(`workspaces/${workspaceId}/boards/${targetBoardId ?? boardId}/lists`, { name }),
    onSuccess: (_data, variables) => qc.invalidateQueries({ queryKey: BOARD_KEYS.detail(variables.targetBoardId ?? boardId) }),
  });
}

export function useUpdateList(workspaceId: string, boardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ listId, ...body }: { listId: string; name?: string; position?: number }) =>
      patch(`workspaces/${workspaceId}/boards/lists/${listId}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: BOARD_KEYS.detail(boardId) }),
  });
}

export function useDeleteList(workspaceId: string, boardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (listId: string) => del(`workspaces/${workspaceId}/boards/lists/${listId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: BOARD_KEYS.detail(boardId) }),
  });
}

export function useCreateCard(workspaceId: string, boardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ listId, ...body }: { listId: string; title: string; description?: string }) =>
      post<Card>(`workspaces/${workspaceId}/boards/lists/${listId}/cards`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: BOARD_KEYS.detail(boardId) }),
  });
}

export function useMoveCard(workspaceId: string, boardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ cardId, listId, position }: { cardId: string; listId: string; position: number }) =>
      patch<Card>(`workspaces/${workspaceId}/boards/cards/${cardId}/move`, { listId, position }),
    onMutate: async ({ cardId, listId, position }) => {
      await qc.cancelQueries({ queryKey: BOARD_KEYS.detail(boardId) });
      const prev = qc.getQueryData<BoardWithLists>(BOARD_KEYS.detail(boardId));

      qc.setQueryData<BoardWithLists>(BOARD_KEYS.detail(boardId), (old) => {
        if (!old) return old;
        let movedCard: Card | undefined;
        const lists = old.lists.map((l) => ({
          ...l,
          cards: l.cards?.filter((c) => {
            if (c.id === cardId) { movedCard = c; return false; }
            return true;
          }),
        }));
        if (!movedCard) return old;
        movedCard = { ...movedCard, listId, position };
        return {
          ...old,
          lists: lists.map((l) =>
            l.id === listId
              ? { ...l, cards: [...(l.cards ?? []), movedCard!].sort((a, b) => a.position - b.position) }
              : l,
          ),
        };
      });

      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(BOARD_KEYS.detail(boardId), ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: BOARD_KEYS.detail(boardId) }),
  });
}

export function useUpdateCard(workspaceId: string, boardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ cardId, ...body }: { cardId: string; title?: string; description?: string; dueDate?: string | null; assigneeIds?: string[] }) =>
      patch<Card>(`workspaces/${workspaceId}/boards/cards/${cardId}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: BOARD_KEYS.detail(boardId) }),
  });
}

export function useArchiveCard(workspaceId: string, boardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (cardId: string) => patch<Card>(`workspaces/${workspaceId}/boards/cards/${cardId}/archive`, {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: BOARD_KEYS.detail(boardId) }),
  });
}

export function useCardComments(workspaceId: string, cardId: string) {
  return useQuery({
    queryKey: BOARD_KEYS.comments(cardId),
    queryFn: () => get<CardComment[]>(`workspaces/${workspaceId}/boards/cards/${cardId}/comments`),
    enabled: !!cardId,
  });
}

export function useCreateCardComment(workspaceId: string, boardId: string, cardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (content: string) => post<CardComment>(`workspaces/${workspaceId}/boards/cards/${cardId}/comments`, { content }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: BOARD_KEYS.comments(cardId) });
      qc.invalidateQueries({ queryKey: BOARD_KEYS.detail(boardId) });
    },
  });
}
