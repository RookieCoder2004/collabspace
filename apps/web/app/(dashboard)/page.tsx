'use client';

import { useWorkspaces } from '@/hooks/useWorkspace';
import { useAuth } from '@/hooks/useAuth';
import { Spinner, EmptyState } from '@/components/ui';
import Link from 'next/link';
import { timeAgo } from '@/lib/utils';

function WorkspaceCard({ ws }: { ws: any }) {
  return (
    <div className="card p-5 hover:shadow-md transition-shadow">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl bg-brand-100 flex items-center justify-center text-base font-semibold text-brand-700">
          {ws.name[0].toUpperCase()}
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-gray-900 truncate">{ws.name}</h3>
          {ws.description && <p className="text-xs text-gray-400 truncate">{ws.description}</p>}
        </div>
        <span className="ml-auto text-[11px] font-medium px-2 py-0.5 rounded-full bg-brand-50 text-brand-600 border border-brand-100">
          {ws.role}
        </span>
      </div>
      <div className="flex gap-2">
        <Link
          href={`/workspace/${ws.id}/notes`}
          className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs text-gray-600 border border-gray-200 hover:bg-gray-50 hover:border-brand-200 hover:text-brand-600 transition-colors"
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="2" y="2" width="12" height="12" rx="2"/><line x1="5" y1="6" x2="11" y2="6"/><line x1="5" y1="9" x2="9" y2="9"/>
          </svg>
          Notes
        </Link>
        <Link
          href={`/workspace/${ws.id}/boards`}
          className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs text-gray-600 border border-gray-200 hover:bg-gray-50 hover:border-brand-200 hover:text-brand-600 transition-colors"
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="1" y="3" width="4" height="10" rx="1"/><rect x="6" y="3" width="4" height="7" rx="1"/><rect x="11" y="3" width="4" height="12" rx="1"/>
          </svg>
          Boards
        </Link>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user }                    = useAuth();
  const { data: workspaces, isLoading } = useWorkspaces();

  const hour   = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-4xl mx-auto px-8 py-10">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-gray-900">
            {greeting}{user ? `, ${user.name.split(' ')[0]}` : ''} 👋
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        </div>

        {/* Workspaces */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-700">Your workspaces</h2>
            <span className="text-xs text-gray-400">{workspaces?.length ?? 0} total</span>
          </div>

          {isLoading && (
            <div className="flex justify-center py-12"><Spinner className="w-6 h-6" /></div>
          )}

          {!isLoading && !workspaces?.length && (
            <EmptyState
              title="No workspaces yet"
              description="Create your first workspace to start collaborating."
            />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {workspaces?.map((ws) => <WorkspaceCard key={ws.id} ws={ws} />)}
          </div>
        </section>

        {/* Quick tips */}
        <section className="bg-gradient-to-br from-brand-50 to-white rounded-xl border border-brand-100 p-6">
          <h2 className="text-sm font-semibold text-gray-800 mb-3">Get started</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { emoji: '📝', title: 'Write a note', desc: 'Capture ideas in markdown with real-time sync' },
              { emoji: '📋', title: 'Create a board', desc: 'Organize work with Kanban drag-and-drop' },
              { emoji: '👥', title: 'Invite your team', desc: 'Collaborate in shared workspaces' },
            ].map((tip) => (
              <div key={tip.title} className="bg-white rounded-lg border border-brand-100 p-4">
                <div className="text-2xl mb-2">{tip.emoji}</div>
                <p className="text-xs font-semibold text-gray-800">{tip.title}</p>
                <p className="text-xs text-gray-500 mt-0.5">{tip.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
