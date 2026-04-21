'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useCallback } from 'react';
import { get, post, patch, del } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import type { Note } from '@collabspace/types';

export const NOTE_KEYS = {
  list:   (wsId: string) => ['notes', wsId] as const,
  detail: (id: string)   => ['notes', 'detail', id] as const,
};

export function useNotes(workspaceId: string) {
  return useQuery({
    queryKey: NOTE_KEYS.list(workspaceId),
    queryFn:  () => get<Note[]>(`workspaces/${workspaceId}/notes`),
    enabled:  !!workspaceId,
  });
}

export function useNote(workspaceId: string, noteId: string) {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: NOTE_KEYS.detail(noteId),
    queryFn:  () => get<Note>(`workspaces/${workspaceId}/notes/${noteId}`),
    enabled:  !!noteId,
  });

  // Real-time sync — update cache when another user saves
  useEffect(() => {
    const socket = getSocket();
    socket.emit('note:join', noteId);

    const onUpdate = (payload: { noteId: string; title: string; content: string }) => {
      if (payload.noteId !== noteId) return;
      qc.setQueryData<Note>(NOTE_KEYS.detail(noteId), (old) =>
        old ? { ...old, title: payload.title, content: payload.content } : old,
      );
    };

    socket.on('note:updated', onUpdate);
    return () => {
      socket.emit('note:leave', noteId);
      socket.off('note:updated', onUpdate);
    };
  }, [noteId, qc]);

  return query;
}

export function useCreateNote(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { title?: string; content?: string }) =>
      post<Note>(`workspaces/${workspaceId}/notes`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: NOTE_KEYS.list(workspaceId) }),
  });
}

export function useUpdateNote(workspaceId: string, noteId: string) {
  const qc     = useQueryClient();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mutation = useMutation({
    mutationFn: (body: { title?: string; content?: string }) =>
      patch<Note>(`workspaces/${workspaceId}/notes/${noteId}`, body),
    onSuccess: (updated) => {
      qc.setQueryData(NOTE_KEYS.detail(noteId), updated);
      qc.invalidateQueries({ queryKey: NOTE_KEYS.list(workspaceId) });
      // Broadcast to room
      const socket = getSocket();
      socket.emit('note:update', {
        noteId,
        workspaceId,
        title:   updated.title,
        content: updated.content,
      });
    },
  });

  // Debounced auto-save
  const autoSave = useCallback(
    (body: { title?: string; content?: string }) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => mutation.mutate(body), 1500);
    },
    [mutation],
  );

  return { mutation, autoSave };
}

export function useDeleteNote(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (noteId: string) => del(`workspaces/${workspaceId}/notes/${noteId}`),
    onSuccess:  () => qc.invalidateQueries({ queryKey: NOTE_KEYS.list(workspaceId) }),
  });
}
