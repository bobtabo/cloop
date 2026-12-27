/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Metadata } from 'next';

import { PolicyPage } from '@/features/policy';
import { AppShell } from '@/shared/components';

export const metadata: Metadata = { title: 'プライバシーポリシー | cloop' };

/**
 * プライバシーポリシーのページです。
 *
 * @returns 描画する要素
 */
export default function PrivacyPage() {
  return (
    <AppShell>
      <PolicyPage title="プライバシーポリシー" />
    </AppShell>
  );
}
