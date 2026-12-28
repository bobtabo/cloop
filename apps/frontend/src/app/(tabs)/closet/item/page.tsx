/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Suspense } from 'react';

import { ItemDetailScreen } from '@/features/closet';

/**
 * アイテム詳細のページです（`/closet/item?id=`）。
 *
 * @returns 描画する要素
 */
export default function ItemDetailPage() {
  // クエリ（useSearchParams）は開いたあとに読むため、静的エクスポートでは Suspense で囲む
  return (
    <Suspense>
      <ItemDetailScreen />
    </Suspense>
  );
}
