/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { usePendingApprovalCount } from '@/features/approval';

import { useAdminSession } from '../hooks/useAdminSession';
import { useSidebar } from '../hooks/useSidebar';
import { AdminAccountContext } from '../lib/admin-account-context';
import { menuGroupsFor, requiredRoleForPath } from '../lib/menu';
import { hasRole } from '../lib/role';
import { ConsoleHeader } from './ConsoleHeader';
import { ConsoleSidebar } from './ConsoleSidebar';

/**
 * ログインしたあとの画面の枠（上部・サイドバー・中身）のコンポーネントです。
 * ログイン中の管理者を確かめてから表示し、ログインしていなければログインの画面へ戻ります。
 * 画面を移っても、サイドバーの開閉を保ちます。
 *
 * @param props - 中に表示する画面
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function ConsoleLayout({ children }: { children: ReactNode }) {
  const sidebar = useSidebar();
  const pathname = usePathname();
  const { me, error, logout } = useAdminSession();
  const pendingCount = usePendingApprovalCount(me !== null && hasRole(me, 'administrator'), pathname);
  if (me === null) {
    return (
      <div className="flex h-dvh min-w-[1024px] items-center justify-center text-lg text-text-muted">
        {error === null ? <p role="status">読み込んでいます…</p> : <p role="alert">{error}</p>}
      </div>
    );
  }
  return (
    <div className="flex h-dvh min-w-[1024px] flex-col">
      <ConsoleHeader
        collapsed={sidebar.collapsed}
        onToggle={sidebar.toggle}
        account={{ name: me.name, avatarUrl: me.avatar_url, onLogout: logout }}
        pendingCount={pendingCount}
      />
      <div className="flex min-h-0 flex-1">
        <ConsoleSidebar groups={menuGroupsFor(me)} collapsed={sidebar.collapsed} onExpand={sidebar.expand} />
        <main className="min-w-0 flex-1 overflow-y-auto px-10 py-10">
          {/* 権限の無い画面は出さない（業務の API はバックエンドでも拒む） */}
          {hasRole(me, requiredRoleForPath(pathname)) ? (
            <AdminAccountContext value={me}>{children}</AdminAccountContext>
          ) : (
            <p role="alert" className="text-lg text-text-muted">
              この画面を使う権限がありません。
            </p>
          )}
        </main>
      </div>
    </div>
  );
}
