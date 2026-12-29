/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AppError } from '../support/errors/app-error';

/**
 * 管理者として登録されていない人のログインのエラークラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class NotAdminError extends AppError {
  readonly kind = 'unauthenticated';

  /**
   * コンストラクタです。
   */
  constructor() {
    super('not_admin');
  }
}
