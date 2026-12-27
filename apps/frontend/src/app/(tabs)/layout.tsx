/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ReactNode } from 'react';

import { RequireAuth } from '@/features/auth';
import { AppShell } from '@/shared/components';

/**
 * ログイン後のタブの画面（ホーム・クローゼット・着用履歴・マイページ）のレイアウトのコンポーネントです。
 *
 * @param props - 中に表示する画面
 * @returns 描画する要素
 */
export default function TabsLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell tabs>
      <RequireAuth>{children}</RequireAuth>
    </AppShell>
  );
}
