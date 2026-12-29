/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Metadata } from 'next';

import { HomeScreen } from '@/features/home';

export const metadata: Metadata = {
  title: 'ホーム | cloop Admin Console',
  description: 'cloop の管理サイトのホームの画面です。',
};

/**
 * ホームのページです。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export default function HomePage() {
  return <HomeScreen />;
}
