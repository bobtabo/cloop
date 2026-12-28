/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { FieldViolation } from '../support/errors';
import { AppError } from '../support/errors/app-error';

/**
 * 形式の検証のエラー（400 `validation_error`）のクラスです。
 * 違反をまとめて持ちます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ValidationError extends AppError {
  readonly kind = 'validation';

  /**
   * コンストラクタです。
   *
   * @param errors - 違反の一覧
   */
  constructor(readonly errors: readonly FieldViolation[]) {
    super('validation_error');
  }
}
