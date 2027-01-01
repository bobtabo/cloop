/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Metadata } from 'next';

import { AnnouncementListScreen } from '@/features/content';

export const metadata: Metadata = {
  title: 'お知らせ | cloop Admin Console',
  description: 'cloop の管理サイトのお知らせの画面です。',
};

/**
 * お知らせの画面です。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export default function AnnouncementsPage() {
  return <AnnouncementListScreen />;
}
