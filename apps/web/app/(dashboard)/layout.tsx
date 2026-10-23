'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Sidebar } from '@/components/layout/Sidebar';
import { useAuthStore } from '@/store/authStore';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const isAuthed = useAuthStore((s) => !!s.accessToken);

  useEffect(() => {
    if (hasHydrated && !isAuthed) router.replace('/login');
  }, [hasHydrated, isAuthed, router]);

  if (!hasHydrated || !isAuthed) return null;

  if (pathname === '/') {
    return <div className="h-screen overflow-hidden bg-[#f1f5f7]">{children}</div>;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar />
      <main className="flex-1 flex flex-col overflow-hidden">
        {children}
      </main>
    </div>
  );
}
