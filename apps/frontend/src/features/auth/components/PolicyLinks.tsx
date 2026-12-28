/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import Link from 'next/link';

/**
 * 利用規約・プライバシーポリシーへのリンクのコンポーネントです（#41、ログイン画面とマイページの下に出します）。
 *
 * @returns 描画する要素
 */
export function PolicyLinks() {
  return (
    <nav aria-label="規約" className="mt-4 flex justify-center gap-4 text-sm text-text-muted underline">
      <Link href="/terms">利用規約</Link>
      <Link href="/privacy">プライバシーポリシー</Link>
    </nav>
  );
}
