/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Suspense } from 'react';

import { WearRecordDetailScreen } from '@/features/history';

/**
 * 着用履歴の詳細のページです（`/history/record?id=`）。
 *
 * @returns 描画する要素
 */
export default function WearRecordPage() {
  // クエリ（useSearchParams）は開いたあとに読むため、静的エクスポートでは Suspense で囲む
  return (
    <Suspense>
      <WearRecordDetailScreen />
    </Suspense>
  );
}
