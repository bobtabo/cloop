/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AsyncLocalStorage } from 'node:async_hooks';

/**
 * リクエスト（またはジョブ）の文脈。
 * ログに自動で付ける（#49）。
 */
export type LogContext = {
  requestId?: string;
  userId?: string | number;
  jobId?: string;
};

const storage = new AsyncLocalStorage<LogContext>();

/**
 * 文脈を設定して fn を動かします。
 * fn の中（非同期の続きを含む）のログに、文脈の項目が付きます。
 *
 * @param context - ログの文脈（リクエスト ID・ユーザー ID・ジョブ ID）
 * @param fn - 文脈の中で動かす処理
 * @returns fn の戻り値
 */
export function runWithLogContext<T>(context: LogContext, fn: () => T): T {
  return storage.run({ ...context }, fn);
}

/**
 * いまの文脈に項目を足します（認証の後にユーザー ID を足すなど）。
 * 文脈の外では何もしません。
 *
 * @param fields - 足す項目
 */
export function setLogContext(fields: Partial<LogContext>): void {
  const current = storage.getStore();
  if (current) Object.assign(current, fields);
}

/**
 * いまのログの文脈を返します。
 *
 * @returns ログの文脈。
 * 文脈の外では undefined
 */
export function getLogContext(): LogContext | undefined {
  return storage.getStore();
}
