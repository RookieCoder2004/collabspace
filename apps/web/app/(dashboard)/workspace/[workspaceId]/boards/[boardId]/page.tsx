'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useState } from 'react';
import { useBoard, useMoveCard, useCreateCard, useCreateList, useUpdateCard } from '@/hooks/useBoard';
import { KanbanBoard } from '@/components/boards/KanbanBoard';
import { CardModal } from '@/components/boards/CardModal';
import { Spinner } from '@/components/ui';
import type { Card } from '@collabspace/types';

export default function BoardPage() {
  const params = useParams<{ workspaceId: string; boardId: string }>();
  const { workspaceId, boardId } = params;

  const { data: board, isLoading } = useBoard(workspaceId, boardId);
  const moveCard   = useMoveCard(workspaceId, boardId);
  const createCard = useCreateCard(workspaceId, boardId);
  const updateCard = useUpdateCard(workspaceId, boardId);
  const createList = useCreateList(workspaceId, boardId);

  const [activeCard, setActiveCard] = useState<Card | null>(null);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Spinner className="w-6 h-6" />
      </div>
    );
  }

  if (!board) {
    return (
      <div className="flex-1 flex items-center justify-center text-sm text-gray-500">
        Board not found.{' '}
        <Link href={`/workspace/${workspaceId}/boards`} className="text-brand-600 ml-1 hover:underline">
          Back to boards
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Topbar */}
      <div className="flex items-center gap-3 px-6 py-3 border-b border-gray-100 bg-white flex-shrink-0">
        <Link
          href={`/workspace/${workspaceId}/boards`}
          className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
        >
          <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M10 12L6 8l4-4" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </Link>
        <span className="text-xs text-gray-400">Boards /</span>
        <h1 className="text-sm font-semibold text-gray-900">{board.name}</h1>
        {board.description && (
          <span className="text-xs text-gray-400 hidden sm:block">— {board.description}</span>
        )}
        <div className="ml-auto flex items-center gap-2 text-xs text-gray-400">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-green-400 inline-block" />
            Live sync on
          </span>
          <span>{board.lists.reduce((n, l) => n + (l.cards?.length ?? 0), 0)} cards</span>
        </div>
      </div>

      {/* Board */}
      <div className="flex-1 overflow-hidden">
        <KanbanBoard
          board={board}
          onCardMove={(cardId, toListId, position) =>
            moveCard.mutate({ cardId, listId: toListId, position })
          }
          onCardCreate={(listId, title) =>
            createCard.mutate({ listId, title })
          }
          onCardClick={(card) => setActiveCard(card)}
          onListCreate={(name) => createList.mutate({ name })}
        />
      </div>

      {/* Card detail modal */}
      <CardModal
        card={activeCard}
        onClose={() => setActiveCard(null)}
        onSave={async (data) => {
          if (!activeCard) return;
          await updateCard.mutateAsync({ cardId: activeCard.id, ...data });
        }}
      />
    </div>
  );
}
