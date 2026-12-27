/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { useLocalSearchParams } from 'expo-router';

import { WearRecordEditorScreen } from '@/features/history';

/**
 * 着用情報の編集の画面のルートです。
 *
 * @returns 描画する要素
 */
export default function EditWearRecordRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <WearRecordEditorScreen key={id} id={Number(id)} />;
}
