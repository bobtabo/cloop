/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Metadata } from 'next';

import { DebugScreen } from '@/features/debug';

export const metadata: Metadata = {
  title: 'デバッグ | cloop Admin Console',
  description: 'cloop の管理サイトのデバッグ（Slack の利用承認を試す）の画面です。',
};

/**
 * デバッグの画面です（設定で有効にしたときだけ、メニューに出す）。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export default function DebugPage() {
  return <DebugScreen />;
}
