/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Metadata } from 'next';

import { MaintenanceScreen } from '@/features/maintenance';

export const metadata: Metadata = {
  title: 'メンテナンス管理 | cloop Admin Console',
  description: 'cloop の管理サイトのメンテナンス管理の画面です。',
};

/**
 * メンテナンス管理の画面です。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export default function MaintenancePage() {
  return <MaintenanceScreen />;
}
