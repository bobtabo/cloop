/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { Spinner } from '@/shared/components';

/**
 * 入り口の画面のコンポーネントです。
 * ホームへ移ります（ログインしていなければ、ホームからログイン画面へ移ります）。
 *
 * @returns 描画する要素
 */
export default function Index() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/home');
  }, [router]);
  return (
    <div className="flex justify-center py-16">
      <Spinner label="読み込み中" />
    </div>
  );
}
