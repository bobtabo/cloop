/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AppError } from '../support/errors/app-error';

/**
 * 認証のエラー（401 `unauthenticated`）のクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UnauthenticatedError extends AppError {
  readonly kind = 'unauthenticated';

  /**
   * コンストラクタです。
   *
   * @param reason - ログに出す失敗の理由（#49）
   */
  constructor(readonly reason: string) {
    super('unauthenticated', reason);
  }
}
