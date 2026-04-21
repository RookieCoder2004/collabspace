'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useNotes, useCreateNote, useDeleteNote } from '@/hooks/useNote';
import { useWorkspace } from '@/hooks/useWorkspace';
import { Spinner, EmptyState, Modal } from '@/components/ui';
import { Avatar } from '@/components/ui/Avatar';
import { timeAgo } from '@/lib/utils';

export default function NotesPage() {
  const params      = useParams<{ workspaceId: string }>();
  const router      = useRouter();
  const wsId        = params.workspaceId;

  const { data: workspace }          = useWorkspace(wsId);
  const { data: notes, isLoading }   = useNotes(wsId);
  const createNote                   = useCreateNote(wsId);
  const deleteNote                   = useDeleteNote(wsId);

  const [newTitle,   setNewTitle]    = useState('');
  const [modalOpen,  setModalOpen]   = useState(false);
  const [deleteId,   setDeleteId]    = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const note = await createNote.mutateAsync({ title: newTitle || 'Untitled', content: '' });
    setModalOpen(false);
    setNewTitle('');
    router.push(`/workspace/${wsId}/notes/${note.id}`);
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Topbar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-white">
        <div>
          <p className="text-xs text-gray-400">{workspace?.name}</p>
          <h1 className="text-base font-semibold text-gray-900">Notes</h1>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          <svg className="w-3.5 h-3.5" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
            <line x1="7" y1="1" x2="7" y2="13"/><line x1="1" y1="7" x2="13" y2="7"/>
          </svg>
          New note
        </button>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-6 py-5">
        {isLoading && <div className="flex justify-center py-16"><Spinner className="w-6 h-6" /></div>}

        {!isLoading && !notes?.length && (
          <EmptyState
            title="No notes yet"
            description="Create your first note to start capturing ideas."
            action={
              <button className="btn btn-primary mt-2" onClick={() => setModalOpen(true)}>
                Create note
              </button>
            }
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {notes?.map((note) => (
            <Link
              key={note.id}
              href={`/workspace/${wsId}/notes/${note.id}`}
              className="card p-4 hover:shadow-md transition-shadow group block"
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center flex-shrink-0">
                  <svg className="w-3.5 h-3.5 text-amber-600" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <rect x="2" y="2" width="12" height="12" rx="2"/><line x1="5" y1="6" x2="11" y2="6"/><line x1="5" y1="9" x2="9" y2="9"/>
                  </svg>
                </div>
                <button
                  onClick={(e) => { e.preventDefault(); setDeleteId(note.id); }}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded text-gray-400 hover:text-red-500 transition-all"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <polyline points="2,4 14,4"/><path d="M5 4V3a1 1 0 011-1h4a1 1 0 011 1v1M6 7v5M10 7v5"/><rect x="3" y="4" width="10" height="9" rx="1"/>
                  </svg>
                </button>
              </div>

              <h3 className="text-sm font-semibold text-gray-900 mb-1 line-clamp-2 group-hover:text-brand-600 transition-colors">
                {note.title}
              </h3>
              <p className="text-xs text-gray-400 line-clamp-2 mb-3">
                {note.content.replace(/[#*`\[\]]/g, '').slice(0, 120) || 'Empty note'}
              </p>

              <div className="flex items-center gap-2 mt-auto">
                <Avatar name={note.author.name} avatarUrl={note.author.avatarUrl} size="xs" />
                <span className="text-[11px] text-gray-400">{timeAgo(note.updatedAt)}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Create modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New note"
        footer={
          <>
            <button className="btn" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreate as any} disabled={createNote.isPending}>
              {createNote.isPending ? <Spinner className="w-3.5 h-3.5" /> : 'Create'}
            </button>
          </>
        }
      >
        <form onSubmit={handleCreate}>
          <label className="label">Note title</label>
          <input
            className="input"
            placeholder="e.g. Q3 Roadmap"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            autoFocus
          />
        </form>
      </Modal>

      {/* Delete confirm modal */}
      <Modal
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        title="Delete note"
        size="sm"
        footer={
          <>
            <button className="btn" onClick={() => setDeleteId(null)}>Cancel</button>
            <button
              className="btn bg-red-600 text-white border-red-600 hover:bg-red-700 hover:border-red-700"
              onClick={async () => {
                if (deleteId) await deleteNote.mutateAsync(deleteId);
                setDeleteId(null);
              }}
            >
              Delete
            </button>
          </>
        }
      >
        <p className="text-sm text-gray-600">This note will be permanently deleted. This action cannot be undone.</p>
      </Modal>
    </div>
  );
}
