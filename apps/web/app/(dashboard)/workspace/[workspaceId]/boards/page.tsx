'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useBoards, useCreateBoard } from '@/hooks/useBoard';
import { useWorkspace } from '@/hooks/useWorkspace';
import { Spinner, EmptyState, Modal } from '@/components/ui';
import { timeAgo } from '@/lib/utils';

export default function BoardsPage() {
  const params  = useParams<{ workspaceId: string }>();
  const wsId    = params.workspaceId;

  const { data: workspace }           = useWorkspace(wsId);
  const { data: boards, isLoading }   = useBoards(wsId);
  const createBoard                   = useCreateBoard(wsId);

  const [open,  setOpen]  = useState(false);
  const [name,  setName]  = useState('');
  const [desc,  setDesc]  = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await createBoard.mutateAsync({ name: name.trim(), description: desc.trim() || undefined });
    setOpen(false); setName(''); setDesc('');
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Topbar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-white">
        <div>
          <p className="text-xs text-gray-400">{workspace?.name}</p>
          <h1 className="text-base font-semibold text-gray-900">Boards</h1>
        </div>
        <button className="btn btn-primary" onClick={() => setOpen(true)}>
          <svg className="w-3.5 h-3.5" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
            <line x1="7" y1="1" x2="7" y2="13"/><line x1="1" y1="7" x2="13" y2="7"/>
          </svg>
          New board
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-5">
        {isLoading && <div className="flex justify-center py-16"><Spinner className="w-6 h-6" /></div>}

        {!isLoading && !boards?.length && (
          <EmptyState
            title="No boards yet"
            description="Create a board to start managing tasks with Kanban."
            action={<button className="btn btn-primary mt-2" onClick={() => setOpen(true)}>Create board</button>}
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {boards?.map((board) => (
            <Link
              key={board.id}
              href={`/workspace/${wsId}/boards/${board.id}`}
              className="card p-5 hover:shadow-md transition-shadow group block"
            >
              <div className="w-9 h-9 rounded-xl bg-teal-50 flex items-center justify-center mb-4">
                <svg className="w-4 h-4 text-teal-600" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="1" y="3" width="4" height="10" rx="1"/><rect x="6" y="3" width="4" height="7" rx="1"/><rect x="11" y="3" width="4" height="12" rx="1"/>
                </svg>
              </div>
              <h3 className="text-sm font-semibold text-gray-900 group-hover:text-brand-600 transition-colors mb-1">
                {board.name}
              </h3>
              {board.description && (
                <p className="text-xs text-gray-400 line-clamp-2 mb-3">{board.description}</p>
              )}
              <p className="text-[11px] text-gray-400 mt-2">Updated {timeAgo(board.updatedAt)}</p>
            </Link>
          ))}
        </div>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New board"
        footer={
          <>
            <button className="btn" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreate as any} disabled={createBoard.isPending}>
              {createBoard.isPending ? <Spinner className="w-3.5 h-3.5" /> : 'Create'}
            </button>
          </>
        }
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="label">Board name</label>
            <input className="input" placeholder="Product Roadmap" value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
          </div>
          <div>
            <label className="label">Description <span className="text-gray-400">(optional)</span></label>
            <textarea className="input resize-none" rows={2} placeholder="What is this board for?" value={desc} onChange={(e) => setDesc(e.target.value)} />
          </div>
        </form>
      </Modal>
    </div>
  );
}
