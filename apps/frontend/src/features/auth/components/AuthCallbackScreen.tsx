/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import Link from 'next/link';

import { Emblem } from '@/shared/components';

import { useAuthCallback } from '../hooks/useAuthCallback';

/**
 * Google の認可画面から戻ってきたときの画面のコンポーネントです。
 * ログインの途中は「ログインしています」を出し、できなかったら文言とログインの画面へ戻るリンクを出します。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function AuthCallbackScreen() {
  const error = useAuthCallback();
  return (
    <main className="flex min-h-dvh min-w-[1024px] flex-col items-center justify-center gap-8 px-6 pb-24">
      <Emblem size={120} />
      {error === null ? (
        <p role="status" className="text-lg text-text-muted">
          ログインしています…
        </p>
      ) : (
        <>
          <p role="alert" className="max-w-[560px] text-center text-lg">
            {error}
          </p>
          <Link
            href="/"
            className="flex h-12 items-center rounded-xl border border-border-control bg-surface px-8 text-base font-bold shadow-control hover:shadow-soft"
          >
            ログインの画面へ戻る
          </Link>
        </>
      )}
    </main>
  );
}
