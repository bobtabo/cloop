/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Suspense } from 'react';

import { MyPageScreen } from '@/features/mypage';

/**
 * マイページです。
 *
 * @returns 描画する要素
 */
export default function MyPage() {
  // クエリ（useSearchParams）は開いたあとに読むため、静的エクスポートでは Suspense で囲む
  return (
    <Suspense>
      <MyPageScreen />
    </Suspense>
  );
}
