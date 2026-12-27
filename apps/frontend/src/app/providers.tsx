/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import type { ReactNode } from 'react';

import { AuthProvider } from '@/features/auth';
import { ToastProvider } from '@/shared/components';

/**
 * アプリ全体で使う状態（ログインの状態・短い通知）を持つコンポーネントです。
 *
 * @param props - 中に表示する画面
 * @returns 描画する要素
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <ToastProvider>{children}</ToastProvider>
    </AuthProvider>
  );
}
