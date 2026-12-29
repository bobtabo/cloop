/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AppError } from '../support/errors/app-error';

/**
 * 管理サイトのアカウントが利用できない（拒否・停止・未登録）ときのログインのエラークラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AccountNotActiveError extends AppError {
  readonly kind = 'forbidden';

  /**
   * コンストラクタです。
   */
  constructor() {
    super('account_not_active');
  }
}
