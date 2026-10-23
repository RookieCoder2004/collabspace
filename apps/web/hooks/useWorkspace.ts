'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { get, post, del } from '@/lib/api';
import { useEffect } from 'react';
import { getSocket, joinSocketRoom } from '@/lib/socket';
import type { Workspace, WorkspaceWithMembers } from '@collabspace/types';

export const WS_KEYS = {
  list:   ['workspaces'] as const,
  detail: (id: string) => ['workspaces', id] as const,
};

export function useWorkspaces() {
  return useQuery({
    queryKey: WS_KEYS.list,
    queryFn:  () => get<(Workspace & { role: string })[]>('workspaces'),
  });
}

export function useWorkspace(id: string) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: WS_KEYS.detail(id),
    queryFn:  () => get<WorkspaceWithMembers>(`workspaces/${id}`),
    enabled:  !!id,
  });

  useEffect(() => {
    if (!id) return;
    const socket = getSocket();
    const leaveRoom = joinSocketRoom('workspace:join', 'workspace:leave', id);
    const onChanged = (payload: { workspaceId: string }) => {
      if (payload.workspaceId !== id) return;
      qc.invalidateQueries({ queryKey: WS_KEYS.detail(id) });
      qc.invalidateQueries({ queryKey: WS_KEYS.list });
      qc.invalidateQueries({ queryKey: ['boards', id] });
      qc.invalidateQueries({ queryKey: ['notes', id] });
    };
    socket.on('workspace:changed', onChanged);
    return () => {
      leaveRoom();
      socket.off('workspace:changed', onChanged);
    };
  }, [id, qc]);

  return query;
}

export function useCreateWorkspace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; description?: string }) =>
      post<WorkspaceWithMembers>('workspaces', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: WS_KEYS.list }),
  });
}

export function useInviteMember(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { email: string; role: 'ADMIN' | 'MEMBER' }) =>
      post(`workspaces/${workspaceId}/members`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: WS_KEYS.detail(workspaceId) }),
  });
}

export function useRemoveMember(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => del(`workspaces/${workspaceId}/members/${userId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: WS_KEYS.detail(workspaceId) }),
  });
}
