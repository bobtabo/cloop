/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { LogoutButton } from '@/features/auth';
import { PageTitle } from '@/shared/components';

/**
 * マイページの画面のコンポーネントです（利用設定・ログイン方法などは #140 で作ります）。
 *
 * @returns 描画する要素
 */
export default function MyPage() {
  return (
    <>
      <PageTitle>マイページ</PageTitle>
      <LogoutButton />
    </>
  );
}
