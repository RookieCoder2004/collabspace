'use client';

import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { post } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { queryClient } from '@/lib/queryClient';
import { disconnectSocket, refreshSocketAuth } from '@/lib/socket';
import type { AuthResponse } from '@collabspace/types';

function setAccessCookie(token: string) {
  document.cookie = `cs-access-token=${encodeURIComponent(token)}; path=/; max-age=900; samesite=lax`;
}

function clearAccessCookie() {
  document.cookie = 'cs-access-token=; path=/; max-age=0; samesite=lax';
}

function getPostAuthPath() {
  const next = new URLSearchParams(window.location.search).get('next');
  return next?.startsWith('/') && !next.startsWith('//') ? next : '/';
}

export function useAuth() {
  const router   = useRouter();
  const store    = useAuthStore();

  const loginMutation = useMutation({
    mutationFn: (creds: { email: string; password: string }) =>
      post<AuthResponse>('auth/login', creds),
    onSuccess: (data) => {
      store.setAuth(data.user, data.tokens);
      setAccessCookie(data.tokens.accessToken);
      refreshSocketAuth();
      queryClient.clear();
      router.replace(getPostAuthPath());
    },
  });

  const registerMutation = useMutation({
    mutationFn: (body: { name: string; email: string; password: string }) =>
      post<AuthResponse>('auth/register', body),
    onSuccess: (data) => {
      store.setAuth(data.user, data.tokens);
      setAccessCookie(data.tokens.accessToken);
      refreshSocketAuth();
      queryClient.clear();
      router.replace(getPostAuthPath());
    },
  });

  const logout = async () => {
    try {
      if (store.refreshToken) {
        await post('auth/logout', { refreshToken: store.refreshToken });
      }
    } finally {
      store.clearAuth();
      clearAccessCookie();
      disconnectSocket();
      queryClient.clear();
      router.replace('/login');
    }
  };

  return {
    user:     store.user,
    isAuthed: !!store.accessToken,
    hasHydrated: store.hasHydrated,
    login:    loginMutation,
    register: registerMutation,
    logout,
  };
}
