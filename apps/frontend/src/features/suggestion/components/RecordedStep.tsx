/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';

import { Icon } from '@/shared/components';

/**
 * 着用履歴の登録完了のコンポーネントです。
 *
 * @returns 描画する要素
 */
export function RecordedStep() {
  const heading = useRef<HTMLHeadingElement>(null);
  // 登録のボタンが消えるため、完了の見出しにフォーカスを移して、読み上げでも伝える
  useEffect(() => heading.current?.focus(), []);
  return (
    <section aria-live="polite" className="flex flex-col items-center gap-4 pt-10 text-center">
      <span className="flex size-20 items-center justify-center rounded-full bg-green-soft text-green">
        <Icon name="check" size={44} strokeWidth={2.4} />
      </span>
      <h2 ref={heading} tabIndex={-1} className="text-xxl font-extrabold outline-none">
        着用履歴に登録しました
      </h2>
      <Link
        href="/history"
        className="flex min-h-[54px] w-full items-center justify-center rounded-full border border-primary-gradient-end bg-linear-to-b from-primary-gradient-start to-primary-gradient-end text-xl font-extrabold text-text-on-primary shadow-card"
      >
        着用履歴を見る
      </Link>
      <Link
        href="/home"
        className="flex min-h-[54px] w-full items-center justify-center rounded-full border border-border-control bg-surface-bright text-xl font-extrabold shadow-card"
      >
        ホームへ
      </Link>
    </section>
  );
}
