/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Metadata } from 'next';

import { PolicyScreen } from '@/features/content';

export const metadata: Metadata = {
  title: 'プライバシーポリシー | cloop Admin Console',
  description: 'cloop の管理サイトのプライバシーポリシー（版の管理）の画面です。',
};

/**
 * プライバシーポリシーの画面です。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export default function PolicyPrivacyPage() {
  return <PolicyScreen kind="privacy" />;
}
