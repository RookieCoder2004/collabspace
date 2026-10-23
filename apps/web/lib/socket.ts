import { io, type Socket } from 'socket.io-client';
import { useAuthStore } from '@/store/authStore';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL ?? 'http://localhost:4000';

let socket: Socket | null = null;
const joinedRooms = new Map<string, Set<string>>();

function joinRememberedRooms() {
  if (!socket) return;
  for (const [joinEvent, ids] of joinedRooms) {
    for (const id of ids) socket.emit(joinEvent, id);
  }
}

export function getSocket(): Socket {
  const token = useAuthStore.getState().accessToken;
  if (socket) {
    socket.auth = { token };
    if (!socket.connected && token) socket.connect();
    return socket;
  }

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket'],
    autoConnect: true,
  });

  socket.on('connect', joinRememberedRooms);

  socket.on('connect_error', (err) => {
    console.error('[socket] connect error:', err.message);
  });

  return socket;
}

export function joinSocketRoom(joinEvent: string, leaveEvent: string, id: string) {
  const currentSocket = getSocket();
  const ids = joinedRooms.get(joinEvent) ?? new Set<string>();
  ids.add(id);
  joinedRooms.set(joinEvent, ids);
  if (currentSocket.connected) currentSocket.emit(joinEvent, id);
  return () => {
    joinedRooms.get(joinEvent)?.delete(id);
    if (joinedRooms.get(joinEvent)?.size === 0) joinedRooms.delete(joinEvent);
    currentSocket.emit(leaveEvent, id);
  };
}

export function refreshSocketAuth() {
  if (!socket) return;
  socket.auth = { token: useAuthStore.getState().accessToken };
  if (socket.connected) socket.disconnect();
  if (useAuthStore.getState().accessToken) socket.connect();
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
  joinedRooms.clear();
}
