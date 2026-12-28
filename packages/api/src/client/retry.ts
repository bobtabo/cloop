/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { isRetryable } from './describe';
import { type ApiError, toApiError } from './errors';

/** 参照の結果（openapi-fetch の結果の形）。 */
type ReadResult<T> = { data?: T; error?: unknown; response: Response };

export type ReadOutcome<T> = { ok: true; data: T } | { ok: false; error: ApiError };

export type RetryOptions = {
  /** 最初の 1 回のあとに再試行する回数 */
  retries?: number;
  /**
   * 再試行の前に待つ時間（ミリ秒）。
   * 回数ごとに倍にする
   */
  delayMs?: number;
  /** 待ち方の差し替え（テスト用） */
  sleep?: (ms: number) => Promise<void>;
};

/**
 * 指定した時間だけ待ちます。
 *
 * @param ms - 待つ時間（ミリ秒）
 * @returns 待ち終わったら解決する Promise
 */
const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * 参照（GET）を、一時的な失敗（通信の失敗・5xx）のときに数回まで自動で再試行します（#33・#41）。
 * 登録・更新は二重に送らないよう、ここでは再試行しません（冪等キーを付けて利用者の操作で送り直します）。
 *
 * @param read - 参照の処理
 * @param options - 再試行の回数・間隔・待つ関数
 * @returns 参照の結果
 */
export async function readWithRetry<T>(
  read: () => Promise<ReadResult<T>>,
  { retries = 2, delayMs = 500, sleep = defaultSleep }: RetryOptions = {},
): Promise<ReadOutcome<T>> {
  for (let attempt = 0; ; attempt++) {
    let error: ApiError;
    try {
      const result = await read();
      if (result.error === undefined && result.response.ok) {
        return { ok: true, data: result.data as T };
      }
      error = toApiError(result.response.status, result.error);
    } catch {
      error = toApiError(0, undefined);
    }
    if (attempt >= retries || !isRetryable(error)) {
      return { ok: false, error };
    }
    await sleep(delayMs * 2 ** attempt);
  }
}
