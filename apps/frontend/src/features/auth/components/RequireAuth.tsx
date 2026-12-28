/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';

import { ErrorState, Spinner } from '@/shared/components';

import { useAuth } from '../hooks/AuthProvider';

/** ログインの状態を確かめられなかったときの文言。 */
export const UNAVAILABLE_MESSAGE =
  'ログインの状態を確かめられませんでした。電波の状態を確認して、もう一度お試しください。';

/**
 * ログインが必要な画面を囲むコンポーネントです。
 * ログインしていなければログイン画面へ移ります。
 *
 * @param props - 中に表示する画面
 * @returns 描画する要素
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status, restore } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === 'unauthenticated') router.replace('/login');
  }, [status, router]);

  if (status === 'authenticated') return <>{children}</>;
  if (status === 'unavailable') return <ErrorState message={UNAVAILABLE_MESSAGE} onRetry={() => void restore()} />;
  return (
    <div className="flex justify-center py-16">
      <Spinner label="読み込み中" />
    </div>
  );
}
