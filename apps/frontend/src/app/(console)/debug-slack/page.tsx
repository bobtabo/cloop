/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Metadata } from 'next';

import { DebugSlackScreen } from '@/features/debug';

export const metadata: Metadata = {
  title: 'Slack 通知 | cloop Admin Console',
  description: 'cloop の管理サイトのデバッグの、Slack の利用承認を試す画面です。',
};

/**
 * デバッグの、Slack の利用承認を試す画面です（設定で有効にしたときだけ、メニューに出す）。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export default function DebugSlackPage() {
  return <DebugSlackScreen />;
}
