'use client';

import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { post } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import type { AuthResponse } from '@collabspace/types';

export function useAuth() {
  const router   = useRouter();
  const store    = useAuthStore();

  const loginMutation = useMutation({
    mutationFn: (creds: { email: string; password: string }) =>
      post<AuthResponse>('auth/login', creds),
    onSuccess: (data) => {
      store.setAuth(data.user, data.tokens);
      document.cookie = `cs-access-token=${data.tokens.accessToken}; path=/; max-age=900`;
      router.push('/');
    },
  });

  const registerMutation = useMutation({
    mutationFn: (body: { name: string; email: string; password: string }) =>
      post<AuthResponse>('auth/register', body),
    onSuccess: (data) => {
      store.setAuth(data.user, data.tokens);
      document.cookie = `cs-access-token=${data.tokens.accessToken}; path=/; max-age=900`;
      router.push('/');
    },
  });

  const logout = async () => {
    try {
      if (store.refreshToken) {
        await post('auth/logout', { refreshToken: store.refreshToken });
      }
    } finally {
      store.clearAuth();
      document.cookie = 'cs-access-token=; path=/; max-age=0';
      router.push('/login');
    }
  };

  return {
    user:     store.user,
    isAuthed: !!store.accessToken,
    login:    loginMutation,
    register: registerMutation,
    logout,
  };
}
