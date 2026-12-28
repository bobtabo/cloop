/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Metadata, Viewport } from 'next';
import { Noto_Sans_JP } from 'next/font/google';
import type { ReactNode } from 'react';

import './globals.css';
import { Providers } from './providers';

// 文字は Noto Sans JP（#41）、ビルドのときに取り込み、自前で配信する
const notoSansJp = Noto_Sans_JP({
  weight: ['400', '500', '600', '700', '800'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-noto-sans-jp',
});

export const metadata: Metadata = {
  title: 'cloop',
  description: 'AI があなたのクローゼットから、その日の服装を提案します。',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#fbf7f1',
};

/**
 * アプリ全体のレイアウト（html・body・共通の状態）のコンポーネントです。
 *
 * @param props - 中に表示する画面
 * @returns 描画する要素
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja" className={notoSansJp.variable}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
