/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ConflictCode } from '../support/errors';
import { AppError } from '../support/errors/app-error';

/**
 * 状態との衝突のエラー（409）のクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ConflictError extends AppError {
  readonly kind = 'conflict';

  /**
   * コンストラクタです。
   *
   * @param code - エラーの値
   * @param message - エラーの説明
   */
  constructor(code: ConflictCode, message?: string) {
    super(code, message);
  }
}
