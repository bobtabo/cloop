/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Metadata } from 'next';

import { LoginScreen } from '@/features/auth';

export const metadata: Metadata = {
  title: 'ログイン | cloop Admin Console',
  description: 'cloop の管理サイトのログインの画面です。',
  // 管理サイトのため、検索エンジンに載せない
  robots: { index: false, follow: false },
};

/**
 * ログインの画面のページです。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export default function LoginPage() {
  return <LoginScreen />;
}
