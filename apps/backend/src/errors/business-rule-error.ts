/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { BusinessRuleCode } from '../support/errors';
import { AppError } from '../support/errors/app-error';

/**
 * 業務ルールのエラー（400）のクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class BusinessRuleError extends AppError {
  readonly kind = 'business_rule';

  /**
   * コンストラクタです。
   *
   * @param code - エラーの値
   * @param message - エラーの説明
   */
  constructor(code: BusinessRuleCode, message?: string) {
    super(code, message);
  }
}
