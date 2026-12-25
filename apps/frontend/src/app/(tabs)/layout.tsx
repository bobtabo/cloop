import type { ReactNode } from 'react';

import { RequireAuth } from '@/features/auth';
import { AppShell } from '@/shared/components';

/** ログイン後のタブの画面（ホーム・クローゼット・着用履歴・マイページ）。 */
export default function TabsLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell tabs>
      <RequireAuth>{children}</RequireAuth>
    </AppShell>
  );
}
