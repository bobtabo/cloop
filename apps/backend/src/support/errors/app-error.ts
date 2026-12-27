/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ErrorKind } from './error-types';

/**
 * アプリケーションのエラーの基底クラスです。
 *
 * code は API のエラーの値（`message`）になります。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export abstract class AppError extends Error {
  abstract readonly kind: ErrorKind;

  /**
   * コンストラクタです。
   *
   * @param code - エラーの値
   * @param message - エラーの説明（省略時は code）
   * @param options - 原因のエラー
   */
  protected constructor(
    readonly code: string,
    message?: string,
    options?: { cause?: unknown },
  ) {
    super(message ?? code, options);
    this.name = new.target.name;
  }
}
