// ─── User ────────────────────────────────────────────────────────────
export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  provider: 'LOCAL' | 'GOOGLE' | 'GITHUB';
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse {
  user: User;
  tokens: AuthTokens;
}

// ─── Workspace ───────────────────────────────────────────────────────
export type WorkspaceRole = 'ADMIN' | 'MEMBER';

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceMember {
  id: string;
  workspaceId: string;
  userId: string;
  role: WorkspaceRole;
  joinedAt: string;
  user: Pick<User, 'id' | 'name' | 'email' | 'avatarUrl'>;
}

export interface WorkspaceWithMembers extends Workspace {
  members: WorkspaceMember[];
}

// ─── Note ────────────────────────────────────────────────────────────
export interface Note {
  id: string;
  workspaceId: string;
  authorId: string;
  title: string;
  content: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  author: Pick<User, 'id' | 'name' | 'avatarUrl'>;
}

// ─── Board / List / Card ─────────────────────────────────────────────
export interface Board {
  id: string;
  workspaceId: string;
  createdById: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface List {
  id: string;
  boardId: string;
  name: string;
  position: number;
  createdAt: string;
  updatedAt: string;
  cards?: Card[];
}

export interface Card {
  id: string;
  listId: string;
  createdById: string;
  title: string;
  description: string | null;
  position: number;
  dueDate: string | null;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  assignees: Pick<User, 'id' | 'name' | 'avatarUrl'>[];
}

export interface BoardWithLists extends Board {
  lists: List[];
}

// ─── Socket Event Payloads ───────────────────────────────────────────
export interface NoteUpdatePayload {
  noteId: string;
  workspaceId: string;
  title: string;
  content: string;
  updatedBy: string;
}

export interface CardMovePayload {
  cardId: string;
  fromListId: string;
  toListId: string;
  position: number;
  boardId: string;
}

export interface PresencePayload {
  userId: string;
  userName: string;
  workspaceId: string;
  resource?: string; // 'note:<id>' | 'board:<id>'
}

export interface TypingPayload {
  userId: string;
  userName: string;
  noteId: string;
}

// ─── API Utility Types ───────────────────────────────────────────────
export interface ApiError {
  error: string;
  code: string;
  statusCode: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}
