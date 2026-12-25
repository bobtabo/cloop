'use client';

import type { ReactNode } from 'react';

import { AuthProvider } from '@/features/auth';
import { ToastProvider } from '@/shared/components';

/** アプリ全体で使う状態（ログインの状態・短い通知）。 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <ToastProvider>{children}</ToastProvider>
    </AuthProvider>
  );
}
