/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import Link from 'next/link';

import { Icon } from '@/shared/components';

/**
 * 着用履歴の詳細の見出し（着用履歴へ戻るリンク付き）のコンポーネントです。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function WearRecordDetailHeader() {
  return (
    <div className="mb-3 flex items-center gap-2">
      <Link
        href="/history"
        aria-label="着用履歴へ戻る"
        className="flex size-11 items-center justify-center rounded-full"
      >
        <Icon name="back" />
      </Link>
      <h1 className="text-title font-extrabold">着用履歴</h1>
    </div>
  );
}
