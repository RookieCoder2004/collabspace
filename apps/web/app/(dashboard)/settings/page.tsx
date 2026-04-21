'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useWorkspace, useInviteMember, useRemoveMember } from '@/hooks/useWorkspace';
import { useAuth } from '@/hooks/useAuth';
import { Avatar } from '@/components/ui/Avatar';
import { Spinner, Modal } from '@/components/ui';
import { timeAgo } from '@/lib/utils';

export default function SettingsPage() {
  const { user }    = useAuth();

  const [inviteOpen, setInviteOpen] = useState(false);
  const [email,      setEmail]      = useState('');
  const [role,       setRole]       = useState<'MEMBER' | 'ADMIN'>('MEMBER');

  // Get workspaceId from URL if present, else show account settings
  const anyWsId = ''; // resolved via workspace context in real app

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-2xl mx-auto px-8 py-10">
        <h1 className="text-xl font-semibold text-gray-900 mb-8">Settings</h1>

        {/* Profile */}
        <section className="card p-6 mb-6">
          <h2 className="text-sm font-semibold text-gray-800 mb-4">Profile</h2>
          <div className="flex items-center gap-4 mb-5">
            <Avatar name={user?.name ?? 'U'} avatarUrl={user?.avatarUrl} size="lg" />
            <div>
              <p className="text-sm font-semibold text-gray-900">{user?.name}</p>
              <p className="text-xs text-gray-400">{user?.email}</p>
            </div>
          </div>
          <div className="space-y-3">
            <div>
              <label className="label">Display name</label>
              <input className="input" defaultValue={user?.name} />
            </div>
            <div>
              <label className="label">Email</label>
              <input className="input" defaultValue={user?.email} disabled className="input opacity-60 cursor-not-allowed" />
            </div>
          </div>
          <div className="mt-4">
            <button className="btn btn-primary">Save changes</button>
          </div>
        </section>

        {/* Appearance */}
        <section className="card p-6 mb-6">
          <h2 className="text-sm font-semibold text-gray-800 mb-4">Appearance</h2>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-700">Theme</p>
              <p className="text-xs text-gray-400 mt-0.5">Choose your preferred colour scheme</p>
            </div>
            <select className="input w-32">
              <option>System</option>
              <option>Light</option>
              <option>Dark</option>
            </select>
          </div>
        </section>

        {/* Danger zone */}
        <section className="card p-6 border-red-100">
          <h2 className="text-sm font-semibold text-red-700 mb-1">Danger zone</h2>
          <p className="text-xs text-gray-400 mb-4">These actions are irreversible. Please be certain.</p>
          <button className="btn border-red-200 text-red-600 hover:bg-red-50">
            Delete account
          </button>
        </section>
      </div>
    </div>
  );
}
