/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { useLocalSearchParams } from 'expo-router';

import { ClosetScreen } from '@/features/closet';

/**
 * クローゼットの画面のルートです（絞り込むカテゴリーを受け取ります）。
 *
 * @returns 描画する要素
 */
export default function ClosetRoute() {
  const { category } = useLocalSearchParams<{ category?: string }>();
  return <ClosetScreen initialCategory={category} />;
}
