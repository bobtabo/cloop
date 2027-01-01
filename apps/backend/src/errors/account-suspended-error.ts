/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AppError } from '../support/errors/app-error';

/**
 * 利用停止中の利用者が、使えない API を呼んだときのエラークラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AccountSuspendedError extends AppError {
  readonly kind = 'forbidden';

  /**
   * コンストラクタです。
   */
  constructor() {
    super('account_suspended');
  }
}
