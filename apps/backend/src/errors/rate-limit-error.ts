/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AppError } from '../support/errors/app-error';

/**
 * 回数制限の超過（429 `too_many_requests`）のエラークラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class RateLimitError extends AppError {
  readonly kind = 'rate_limited';

  /**
   * コンストラクタです。
   *
   * @param limitName - 超えた回数制限の名前
   */
  constructor(readonly limitName: string) {
    super('too_many_requests', `rate limit exceeded: ${limitName}`);
  }
}
