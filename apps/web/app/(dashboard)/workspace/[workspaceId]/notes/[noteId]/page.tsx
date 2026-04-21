'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import { useNote, useUpdateNote } from '@/hooks/useNote';
import { useSocketEvent, useSocket } from '@/hooks/useSocket';
import { Avatar } from '@/components/ui/Avatar';
import { Spinner } from '@/components/ui';
import { timeAgo } from '@/lib/utils';
import Link from 'next/link';

// Lazy load heavy markdown editor
const MDEditor = dynamic(() => import('@uiw/react-md-editor'), { ssr: false });

interface TypingUser { userId: string; userName: string }

export default function NoteEditorPage() {
  const params = useParams<{ workspaceId: string; noteId: string }>();
  const { workspaceId, noteId } = params;
  const router  = useRouter();
  const socket  = useSocket();

  const { data: note, isLoading } = useNote(workspaceId, noteId);
  const { autoSave, mutation }    = useUpdateNote(workspaceId, noteId);

  const [title,   setTitle]   = useState('');
  const [content, setContent] = useState('');
  const [typing,  setTyping]  = useState<TypingUser | null>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Populate from fetched note
  useEffect(() => {
    if (!note) return;
    setTitle(note.title);
    setContent(note.content);
  }, [note?.id]);

  // Typing indicator from other users
  useSocketEvent<{ userId: string; userName: string; noteId: string }>(
    'note:typing',
    useCallback((payload) => {
      if (payload.noteId !== noteId) return;
      setTyping({ userId: payload.userId, userName: payload.userName });
      if (typingTimer.current) clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => setTyping(null), 3000);
    }, [noteId]),
  );

  const emitTyping = useCallback(() => {
    socket?.emit('note:typing', { noteId });
  }, [socket, noteId]);

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setTitle(val);
    autoSave({ title: val, content });
    emitTyping();
  };

  const handleContentChange = (val: string | undefined) => {
    const v = val ?? '';
    setContent(v);
    autoSave({ title, content: v });
    emitTyping();
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Spinner className="w-6 h-6" />
      </div>
    );
  }

  if (!note) {
    return (
      <div className="flex-1 flex items-center justify-center text-sm text-gray-500">
        Note not found.{' '}
        <Link href={`/workspace/${workspaceId}/notes`} className="text-brand-600 ml-1 hover:underline">
          Back to notes
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Topbar */}
      <div className="flex items-center gap-3 px-6 py-3 border-b border-gray-100 bg-white">
        <Link
          href={`/workspace/${workspaceId}/notes`}
          className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
        >
          <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M10 12L6 8l4-4" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </Link>

        <span className="text-xs text-gray-400">Notes /</span>
        <span className="text-xs text-gray-600 font-medium truncate max-w-[200px]">{note.title}</span>

        <div className="ml-auto flex items-center gap-3">
          {typing && (
            <div className="flex items-center gap-1.5 text-xs text-brand-600 bg-brand-50 px-2.5 py-1 rounded-full">
              <span>{typing.userName.split('@')[0]} is typing</span>
              <span className="flex gap-0.5">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="w-1 h-1 rounded-full bg-brand-400 animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </span>
            </div>
          )}

          {mutation.isPending && (
            <span className="text-xs text-gray-400 flex items-center gap-1.5">
              <Spinner className="w-3 h-3" /> Saving…
            </span>
          )}
          {mutation.isSuccess && !mutation.isPending && (
            <span className="text-xs text-green-600 flex items-center gap-1">
              <svg className="w-3 h-3" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M2 6l3 3 5-5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Saved
            </span>
          )}

          <div className="flex items-center gap-1 text-xs text-gray-400">
            <Avatar name={note.author.name} avatarUrl={note.author.avatarUrl} size="xs" />
            <span>{timeAgo(note.updatedAt)}</span>
          </div>
        </div>
      </div>

      {/* Editor */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-8 py-8">
          <input
            type="text"
            value={title}
            onChange={handleTitleChange}
            placeholder="Untitled"
            className="w-full text-3xl font-bold text-gray-900 placeholder-gray-300 border-none outline-none bg-transparent mb-6 resize-none"
          />

          <div data-color-mode="light">
            <MDEditor
              value={content}
              onChange={handleContentChange}
              preview="edit"
              height={500}
              hideToolbar={false}
              style={{ borderRadius: 8, border: '1px solid #f0f0f0' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
