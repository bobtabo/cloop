/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AppError } from '../support/errors/app-error';

/**
 * CSRF 対策の不合格（403 `forbidden`、Web アプリのクッキーを使うリクエスト、#31）のエラークラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ForbiddenError extends AppError {
  readonly kind = 'forbidden';

  /**
   * コンストラクタです。
   *
   * @param reason - ログに出す失敗の理由
   */
  constructor(readonly reason: string) {
    super('forbidden', reason);
  }
}
