/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Metadata } from 'next';

import { PolicyScreen } from '@/features/content';

export const metadata: Metadata = {
  title: '利用規約 | cloop Admin Console',
  description: 'cloop の管理サイトの利用規約（版の管理）の画面です。',
};

/**
 * 利用規約の画面です。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export default function PolicyTermsPage() {
  return <PolicyScreen kind="terms" />;
}
