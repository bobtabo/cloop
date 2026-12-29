/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Metadata } from 'next';

import { AuthCallbackScreen } from '@/features/auth';

export const metadata: Metadata = {
  title: 'ログイン | cloop Admin Console',
  // 管理サイトのため、検索エンジンに載せない
  robots: { index: false, follow: false },
};

/**
 * Google の認可画面から戻るページです。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export default function AuthCallbackPage() {
  return <AuthCallbackScreen />;
}
