/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ExternalServiceError } from '../../support/errors/external-service-error';

/**
 * Valkey のコマンドを動かし、失敗を ExternalServiceError（503）にします。
 *
 * @param fn - コマンド
 * @returns コマンドの結果
 * @throws ExternalServiceError コマンドに失敗したとき
 */
export async function command<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    throw new ExternalServiceError('valkey', { cause: error });
  }
}

/**
 * 保持期間が 1 秒以上の整数かを確かめます（保持期間のないキーを作らないためです）。
 *
 * @param ttlSeconds - 保持期間（秒）
 * @throws Error 保持期間が正しくないとき
 */
export const assertTtl = (ttlSeconds: number) => {
  if (!Number.isInteger(ttlSeconds) || ttlSeconds <= 0) {
    // 保持期間のないキーは作らない（#23）
    throw new Error(`保持期間は 1 秒以上の整数にしてください: ${ttlSeconds}`);
  }
};
