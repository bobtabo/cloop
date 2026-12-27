/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { useLocalSearchParams } from 'expo-router';

import { WearRecordScreen } from '@/features/history';

/**
 * 着用履歴詳細の画面のルートです。
 *
 * @returns 描画する要素
 */
export default function WearRecordRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <WearRecordScreen key={id} id={Number(id)} />;
}
