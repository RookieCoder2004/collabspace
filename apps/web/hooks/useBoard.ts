'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { get, post, patch, del } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import type { Board, BoardWithLists, Card } from '@collabspace/types';

export const BOARD_KEYS = {
  list:   (wsId: string)  => ['boards', wsId] as const,
  detail: (id: string)    => ['boards', 'detail', id] as const,
};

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
    const socket = getSocket();
    socket.emit('board:join', boardId);

    const onCardMoved = (payload: {
      cardId: string; fromListId: string; toListId: string; position: number;
    }) => {
      qc.invalidateQueries({ queryKey: BOARD_KEYS.detail(boardId) });
    };

    const onCardUpdated = () => {
      qc.invalidateQueries({ queryKey: BOARD_KEYS.detail(boardId) });
    };

    socket.on('card:moved',   onCardMoved);
    socket.on('card:updated', onCardUpdated);

    return () => {
      socket.emit('board:leave', boardId);
      socket.off('card:moved',   onCardMoved);
      socket.off('card:updated', onCardUpdated);
    };
  }, [boardId, qc]);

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

export function useCreateList(workspaceId: string, boardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string }) =>
      post(`workspaces/${workspaceId}/boards/${boardId}/lists`, body),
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
