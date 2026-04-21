'use client';

import {
  DndContext, DragEndEvent, DragOverEvent, DragOverlay, DragStartEvent,
  PointerSensor, useSensor, useSensors, closestCorners,
} from '@dnd-kit/core';
import {
  SortableContext, useSortable, verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useState, useCallback } from 'react';
import type { BoardWithLists, Card, List } from '@collabspace/types';
import { cn, formatDate, isOverdue } from '@/lib/utils';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui';

interface KanbanBoardProps {
  board: BoardWithLists;
  onCardMove:   (cardId: string, toListId: string, position: number) => void;
  onCardCreate: (listId: string, title: string) => void;
  onCardClick:  (card: Card) => void;
  onListCreate: (name: string) => void;
}

// ─── Sortable Card ────────────────────────────────────────────────────
function KanbanCard({ card, onClick }: { card: Card; onClick: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: card.id, data: { type: 'card', card } });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className={cn(
        'bg-white border border-gray-100 rounded-lg p-3 cursor-pointer group',
        'hover:border-brand-200 hover:shadow-sm transition-all',
        isDragging && 'opacity-40 shadow-lg rotate-1',
      )}
    >
      <p className="text-sm text-gray-800 font-medium mb-2 leading-snug">{card.title}</p>

      {card.description && (
        <p className="text-xs text-gray-400 mb-2 line-clamp-2">{card.description}</p>
      )}

      <div className="flex items-center gap-2 flex-wrap">
        {card.dueDate && (
          <span className={cn(
            'flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded-full border',
            isOverdue(card.dueDate)
              ? 'text-red-600 bg-red-50 border-red-200'
              : 'text-gray-500 bg-gray-50 border-gray-200',
          )}>
            <svg className="w-2.5 h-2.5" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.2">
              <rect x="1" y="1.5" width="10" height="9" rx="1.5"/><line x1="4" y1="1" x2="4" y2="3"/><line x1="8" y1="1" x2="8" y2="3"/>
            </svg>
            {formatDate(card.dueDate)}
          </span>
        )}

        {card.assignees?.length > 0 && (
          <div className="ml-auto flex -space-x-1.5">
            {card.assignees.slice(0, 3).map((a) => (
              <Avatar key={a.id} name={a.name} avatarUrl={a.avatarUrl} size="xs"
                className="ring-1 ring-white" />
            ))}
            {card.assignees.length > 3 && (
              <div className="w-6 h-6 rounded-full bg-gray-100 ring-1 ring-white flex items-center justify-center text-[9px] text-gray-500">
                +{card.assignees.length - 3}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Add Card Inline ─────────────────────────────────────────────────
function AddCardForm({ listId, onAdd }: { listId: string; onAdd: (title: string) => void }) {
  const [open,  setOpen]  = useState(false);
  const [title, setTitle] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { setOpen(false); return; }
    onAdd(title.trim());
    setTitle('');
    setOpen(false);
  };

  if (!open) return (
    <button
      onClick={() => setOpen(true)}
      className="flex items-center gap-1.5 w-full px-2 py-1.5 rounded-lg text-xs text-gray-400 hover:text-brand-600 hover:bg-brand-50 transition-colors"
    >
      <svg className="w-3.5 h-3.5" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
        <line x1="7" y1="1" x2="7" y2="13"/><line x1="1" y1="7" x2="13" y2="7"/>
      </svg>
      Add card
    </button>
  );

  return (
    <form onSubmit={submit} className="mt-1">
      <input
        autoFocus
        className="w-full px-2.5 py-1.5 rounded-lg border border-brand-300 text-sm bg-white outline-none ring-2 ring-brand-100 mb-1.5"
        placeholder="Card title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}
      />
      <div className="flex gap-1.5">
        <button type="submit" className="btn btn-primary py-1 text-xs">Add</button>
        <button type="button" className="btn py-1 text-xs" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </form>
  );
}

// ─── Column ───────────────────────────────────────────────────────────
function Column({ list, onCardAdd, onCardClick }: {
  list: List;
  onCardAdd:  (listId: string, title: string) => void;
  onCardClick: (card: Card) => void;
}) {
  const cards = list.cards ?? [];

  return (
    <div className="flex flex-col w-[272px] min-w-[272px] bg-gray-50 rounded-xl border border-gray-200 p-3">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-700">{list.name}</h3>
        <span className="text-[11px] font-medium text-gray-400 bg-gray-200 rounded-full px-1.5 py-0.5">
          {cards.length}
        </span>
      </div>

      <SortableContext items={cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        <div className="flex flex-col gap-2 flex-1">
          {cards.map((card) => (
            <KanbanCard key={card.id} card={card} onClick={() => onCardClick(card)} />
          ))}
        </div>
      </SortableContext>

      <div className="mt-2">
        <AddCardForm listId={list.id} onAdd={(title) => onCardAdd(list.id, title)} />
      </div>
    </div>
  );
}

// ─── Board Root ───────────────────────────────────────────────────────
export function KanbanBoard({ board, onCardMove, onCardCreate, onCardClick, onListCreate }: KanbanBoardProps) {
  const [activeCard, setActiveCard] = useState<Card | null>(null);
  const [addingList, setAddingList] = useState(false);
  const [newListName, setNewListName] = useState('');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );

  const onDragStart = useCallback(({ active }: DragStartEvent) => {
    const card = active.data.current?.card as Card | undefined;
    if (card) setActiveCard(card);
  }, []);

  const onDragEnd = useCallback(({ active, over }: DragEndEvent) => {
    setActiveCard(null);
    if (!over || active.id === over.id) return;

    const cardId    = active.id as string;
    const overType  = over.data.current?.type;

    if (overType === 'card') {
      const overCard = over.data.current?.card as Card;
      onCardMove(cardId, overCard.listId, overCard.position);
    } else if (overType === 'list') {
      const toListId = over.id as string;
      onCardMove(cardId, toListId, 0);
    }
  }, [onCardMove]);

  const submitList = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) { setAddingList(false); return; }
    onListCreate(newListName.trim());
    setNewListName('');
    setAddingList(false);
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={onDragStart} onDragEnd={onDragEnd}>
      <div className="flex gap-3 h-full p-5 overflow-x-auto items-start">
        {board.lists.map((list) => (
          <Column key={list.id} list={list} onCardAdd={onCardCreate} onCardClick={onCardClick} />
        ))}

        {/* Add list */}
        <div className="min-w-[240px] w-[240px]">
          {!addingList ? (
            <button
              onClick={() => setAddingList(true)}
              className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl border border-dashed border-gray-300 text-sm text-gray-400 hover:border-brand-300 hover:text-brand-500 hover:bg-brand-50 transition-colors"
            >
              <svg className="w-4 h-4" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                <line x1="7" y1="1" x2="7" y2="13"/><line x1="1" y1="7" x2="13" y2="7"/>
              </svg>
              Add list
            </button>
          ) : (
            <form onSubmit={submitList} className="bg-gray-50 rounded-xl border border-gray-200 p-3">
              <input
                autoFocus
                className="input mb-2 text-sm"
                placeholder="List name"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Escape') setAddingList(false); }}
              />
              <div className="flex gap-1.5">
                <button type="submit" className="btn btn-primary py-1 text-xs">Add list</button>
                <button type="button" className="btn py-1 text-xs" onClick={() => setAddingList(false)}>Cancel</button>
              </div>
            </form>
          )}
        </div>
      </div>

      <DragOverlay>
        {activeCard && (
          <div className="bg-white border border-brand-200 rounded-lg p-3 shadow-xl rotate-2 opacity-90">
            <p className="text-sm font-medium text-gray-800">{activeCard.title}</p>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
