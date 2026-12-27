/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { errorMessageOf } from '../messages';
import type { ApiError } from './errors';

/**
 * エラーのあとに案内する操作（#41）。
 * - retry：「再試行」を出す（500・503・通信の失敗など）
 * - reload：最新の内容を読み直す（409 の競合）
 * - back：一覧へ戻る（404）
 * - settings：マイページの利用設定へ進める（活動地域が未設定）
 * - reselectImage：登録方法の選択へ戻る（一時領域の画像がない）
 * - login：ログイン画面へ戻る（401）
 * - none：文言だけを出す
 */
export type ErrorAction = 'retry' | 'reload' | 'back' | 'settings' | 'reselectImage' | 'login' | 'none';

export type ErrorDescription = { message: string; action: ErrorAction };

/**
 * 再試行で直る見込みのあるエラー（通信の失敗・429 以外の 5xx）かを判定します。
 *
 * @param error - API のエラー
 * @returns 再試行で直る見込みがあれば true
 */
export function isRetryable(error: ApiError): boolean {
  return error.status === 0 || error.status >= 500;
}

/**
 * API のエラーを、画面に出す文言と次の操作にします（#33・#41。Web・スマホ）。
 *
 * @param error - API のエラー
 * @returns 文言と次の操作
 */
export function describeApiError(error: ApiError): ErrorDescription {
  const message = errorMessageOf(error.message, error.status);
  switch (error.message) {
    case 'region_not_set':
      return { message, action: 'settings' };
    case 'image_not_found':
      return { message, action: 'reselectImage' };
    case 'version_conflict':
      return { message, action: 'reload' };
    case 'unauthenticated':
      return { message, action: 'login' };
    case 'not_found':
      return { message, action: 'back' };
  }
  if (isRetryable(error)) return { message, action: 'retry' };
  return { message, action: 'none' };
}
