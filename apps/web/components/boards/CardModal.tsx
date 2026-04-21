'use client';

import { useState, useEffect } from 'react';
import type { Card } from '@collabspace/types';
import { Modal } from '@/components/ui';
import { Spinner } from '@/components/ui';
import { formatDate, isOverdue } from '@/lib/utils';

interface CardModalProps {
  card:        Card | null;
  onClose:     () => void;
  onSave:      (data: { title: string; description?: string; dueDate?: string | null }) => Promise<void>;
}

export function CardModal({ card, onClose, onSave }: CardModalProps) {
  const [title,    setTitle]    = useState('');
  const [desc,     setDesc]     = useState('');
  const [dueDate,  setDueDate]  = useState('');
  const [saving,   setSaving]   = useState(false);

  useEffect(() => {
    if (!card) return;
    setTitle(card.title);
    setDesc(card.description ?? '');
    setDueDate(card.dueDate ? new Date(card.dueDate).toISOString().slice(0, 16) : '');
  }, [card?.id]);

  const handleSave = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        description: desc.trim() || undefined,
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={!!card}
      onClose={onClose}
      title="Card details"
      size="md"
      footer={
        <>
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? <Spinner className="w-3.5 h-3.5" /> : 'Save changes'}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="label">Title</label>
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
          />
        </div>

        <div>
          <label className="label">Description</label>
          <textarea
            className="input resize-none"
            rows={4}
            placeholder="Add a description…"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
          />
        </div>

        <div>
          <label className="label">Due date</label>
          <input
            type="datetime-local"
            className="input"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
          {card?.dueDate && isOverdue(card.dueDate) && (
            <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
              <svg className="w-3 h-3" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="6" cy="6" r="5"/><line x1="6" y1="3.5" x2="6" y2="6.5"/><circle cx="6" cy="8.5" r=".5" fill="currentColor"/>
              </svg>
              Overdue since {formatDate(card.dueDate)}
            </p>
          )}
        </div>

        {card?.assignees && card.assignees.length > 0 && (
          <div>
            <label className="label">Assignees</label>
            <div className="flex flex-wrap gap-2 mt-1">
              {card.assignees.map((a) => (
                <div key={a.id} className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-gray-100 text-xs text-gray-700">
                  <div className="w-4 h-4 rounded-full bg-brand-100 flex items-center justify-center text-[9px] font-medium text-brand-600">
                    {a.name[0].toUpperCase()}
                  </div>
                  {a.name}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
