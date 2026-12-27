/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { NotFoundCode } from '../support/errors';
import { AppError } from '../support/errors/app-error';

/**
 * 見つからないエラー（404）のクラスです。
 *
 * 存在しない・ほかのユーザーの・論理削除済みを区別しません（#29）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class NotFoundError extends AppError {
  readonly kind = 'not_found';

  /**
   * コンストラクタです。
   *
   * @param code - エラーの値
   * @param message - エラーの説明
   */
  constructor(code: NotFoundCode = 'not_found', message?: string) {
    super(code, message);
  }
}
