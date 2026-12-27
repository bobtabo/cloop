/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// 退会の後片付け。

/**
 * 退会したユーザーの画像・キャッシュを消すメッセージ（SQS。#30）。
 * ジョブ（Valkey に状態を持つ）とは違い、状態を持たず、ユーザー ID だけを持つ。
 */
export type AccountCleanupMessage = { kind: 'account_cleanup'; userId: number; requestId?: string };
