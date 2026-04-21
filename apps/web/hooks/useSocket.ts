'use client';

import { useEffect, useRef } from 'react';
import type { Socket } from 'socket.io-client';
import { getSocket } from '@/lib/socket';
import { useAuthStore } from '@/store/authStore';

export function useSocket() {
  const socketRef = useRef<Socket | null>(null);
  const isAuthed  = useAuthStore((s) => !!s.accessToken);

  useEffect(() => {
    if (!isAuthed) return;
    socketRef.current = getSocket();
    return () => { /* keep alive across nav — disconnect on logout */ };
  }, [isAuthed]);

  return socketRef.current;
}

/** Subscribe to a socket event, auto-cleanup on unmount */
export function useSocketEvent<T = unknown>(
  event: string,
  handler: (data: T) => void,
) {
  const socket = useSocket();

  useEffect(() => {
    if (!socket) return;
    socket.on(event, handler);
    return () => { socket.off(event, handler); };
  }, [socket, event, handler]);
}
