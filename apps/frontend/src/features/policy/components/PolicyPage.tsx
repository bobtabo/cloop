/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import Link from 'next/link';

import { PageTitle } from '@/shared/components';

type PolicyPageProps = {
  title: string;
};

/**
 * 利用規約・プライバシーポリシーの固定のページのコンポーネントです（#50。ログインしていなくても開けます。スマホアプリはアプリ内のブラウザで開きます）。
 *
 * 文面は公開の前に作るため、いまは準備中の案内を出します。
 *
 * @param props - 見出し
 * @returns 描画する要素
 */
export function PolicyPage({ title }: PolicyPageProps) {
  return (
    <article>
      <PageTitle>{title}</PageTitle>
      <p className="text-md">{title}は、サービスの公開の前に掲載します。</p>
      <p className="mt-6 text-sm text-text-muted underline">
        <Link href="/login">cloop のトップへ</Link>
      </p>
    </article>
  );
}
