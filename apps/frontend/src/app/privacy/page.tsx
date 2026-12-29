/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Metadata } from 'next';

import { PolicyPage } from '@/features/policy';

export const metadata: Metadata = { title: 'プライバシーポリシー | cloop' };

/**
 * プライバシーポリシーのページです。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export default function PrivacyPage() {
  return <PolicyPage title="プライバシーポリシー" />;
}
