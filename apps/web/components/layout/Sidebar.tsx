'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Avatar } from '@/components/ui/Avatar';
import { useAuth } from '@/hooks/useAuth';
import { useWorkspaces, useCreateWorkspace } from '@/hooks/useWorkspace';
import { Modal } from '@/components/ui';
import { Spinner } from '@/components/ui';

interface NavItemProps {
  href: string;
  icon: React.ReactNode;
  label: string;
  badge?: string;
}

function NavItem({ href, icon, label, badge }: NavItemProps) {
  const pathname = usePathname();
  const active   = pathname === href || pathname.startsWith(href + '/');
  return (
    <Link
      href={href}
      className={cn(
        'flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors',
        active
          ? 'bg-brand-50 text-brand-700 font-medium'
          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900',
      )}
    >
      <span className="w-4 h-4 flex-shrink-0 opacity-70">{icon}</span>
      <span className="flex-1 truncate">{label}</span>
      {badge && (
        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-brand-100 text-brand-700">
          {badge}
        </span>
      )}
    </Link>
  );
}

const IconHome    = () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 6.5L8 2l6 4.5V14a1 1 0 01-1 1H3a1 1 0 01-1-1V6.5z" strokeLinecap="round" strokeLinejoin="round"/></svg>;
const IconNote    = () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="2" y="2" width="12" height="12" rx="2"/><line x1="5" y1="6" x2="11" y2="6"/><line x1="5" y1="9" x2="9" y2="9"/></svg>;
const IconBoard   = () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="1" y="3" width="4" height="10" rx="1"/><rect x="6" y="3" width="4" height="7" rx="1"/><rect x="11" y="3" width="4" height="12" rx="1"/></svg>;
const IconSettings= () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="2"/><path d="M8 1v2M8 13v2M1 8h2M13 8h2M3.05 3.05l1.41 1.41M11.54 11.54l1.41 1.41M3.05 12.95l1.41-1.41M11.54 4.46l1.41-1.41"/></svg>;
const IconPlus    = () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><line x1="8" y1="2" x2="8" y2="14"/><line x1="2" y1="8" x2="14" y2="8"/></svg>;
const IconChevron = () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M6 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round"/></svg>;

export function Sidebar() {
  const { user, logout } = useAuth();
  const { data: workspaces, isLoading } = useWorkspaces();
  const createWs = useCreateWorkspace();

  const [wsModalOpen,  setWsModalOpen]  = useState(false);
  const [wsName,       setWsName]       = useState('');
  const [wsDesc,       setWsDesc]       = useState('');
  const [expandedWs,   setExpandedWs]   = useState<string | null>(
    workspaces?.[0]?.id ?? null,
  );

  const handleCreateWs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsName.trim()) return;
    const ws = await createWs.mutateAsync({ name: wsName.trim(), description: wsDesc.trim() || undefined });
    setWsModalOpen(false);
    setWsName('');
    setWsDesc('');
    setExpandedWs(ws.id);
  };

  return (
    <>
      <aside className="w-[240px] min-w-[240px] h-full flex flex-col bg-white border-r border-gray-100 overflow-hidden">
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-4 py-4 border-b border-gray-100">
          <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center flex-shrink-0">
            <svg className="w-4 h-4 text-white" viewBox="0 0 16 16" fill="currentColor">
              <rect x="1" y="1" width="6" height="6" rx="1" />
              <rect x="9" y="1" width="6" height="6" rx="1" />
              <rect x="1" y="9" width="6" height="6" rx="1" />
              <rect x="9" y="9" width="6" height="6" rx="1" opacity=".5" />
            </svg>
          </div>
          <span className="text-sm font-semibold text-gray-900">CollabSpace</span>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
          <NavItem href="/"          icon={<IconHome />}     label="Home" />
          <NavItem href="/settings"  icon={<IconSettings />} label="Settings" />

          {/* Workspaces */}
          <div className="pt-4">
            <div className="flex items-center justify-between px-3 mb-1">
              <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">
                Workspaces
              </span>
              <button
                onClick={() => setWsModalOpen(true)}
                className="w-5 h-5 flex items-center justify-center rounded text-gray-400 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                title="New workspace"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <line x1="7" y1="1" x2="7" y2="13" /><line x1="1" y1="7" x2="13" y2="7" />
                </svg>
              </button>
            </div>

            {isLoading && (
              <div className="flex justify-center py-3"><Spinner /></div>
            )}

            {workspaces?.map((ws) => (
              <div key={ws.id}>
                <button
                  onClick={() => setExpandedWs(expandedWs === ws.id ? null : ws.id)}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  <div className="w-5 h-5 rounded bg-brand-100 flex items-center justify-center text-[10px] font-semibold text-brand-700 flex-shrink-0">
                    {ws.name[0].toUpperCase()}
                  </div>
                  <span className="flex-1 text-left truncate">{ws.name}</span>
                  <span className={cn('w-3 h-3 flex-shrink-0 text-gray-400 transition-transform', expandedWs === ws.id && 'rotate-90')}>
                    <IconChevron />
                  </span>
                </button>

                {expandedWs === ws.id && (
                  <div className="ml-4 mt-0.5 space-y-0.5 border-l border-gray-100 pl-2">
                    <NavItem href={`/workspace/${ws.id}/notes`}  icon={<IconNote />}  label="Notes" />
                    <NavItem href={`/workspace/${ws.id}/boards`} icon={<IconBoard />} label="Boards" />
                  </div>
                )}
              </div>
            ))}

            {!isLoading && !workspaces?.length && (
              <button
                onClick={() => setWsModalOpen(true)}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-400 hover:text-brand-600 hover:bg-brand-50 transition-colors border border-dashed border-gray-200 mt-1"
              >
                <span className="w-4 h-4"><IconPlus /></span>
                Create workspace
              </button>
            )}
          </div>
        </nav>

        {/* User footer */}
        {user && (
          <div className="px-2 py-3 border-t border-gray-100">
            <div className="flex items-center gap-2.5 px-2 py-2 rounded-lg group">
              <Avatar name={user.name} avatarUrl={user.avatarUrl} size="sm" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-gray-900 truncate">{user.name}</p>
                <p className="text-[11px] text-gray-400 truncate">{user.email}</p>
              </div>
              <button
                onClick={logout}
                className="opacity-0 group-hover:opacity-100 p-1 rounded text-gray-400 hover:text-red-500 transition-all"
                title="Sign out"
              >
                <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M6 14H3a1 1 0 01-1-1V3a1 1 0 011-1h3M10 11l3-3-3-3M13 8H6" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Create workspace modal */}
      <Modal
        open={wsModalOpen}
        onClose={() => setWsModalOpen(false)}
        title="New workspace"
        footer={
          <>
            <button className="btn" onClick={() => setWsModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreateWs as any} disabled={createWs.isPending}>
              {createWs.isPending ? <Spinner className="w-3.5 h-3.5" /> : 'Create'}
            </button>
          </>
        }
      >
        <form onSubmit={handleCreateWs} className="space-y-4">
          <div>
            <label className="label">Workspace name</label>
            <input className="input" placeholder="Acme Corp" value={wsName} onChange={(e) => setWsName(e.target.value)} required />
          </div>
          <div>
            <label className="label">Description <span className="text-gray-400">(optional)</span></label>
            <textarea
              className="input resize-none"
              rows={3}
              placeholder="What does this workspace cover?"
              value={wsDesc}
              onChange={(e) => setWsDesc(e.target.value)}
            />
          </div>
        </form>
      </Modal>
    </>
  );
}
