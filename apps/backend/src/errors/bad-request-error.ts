/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AppError } from '../support/errors/app-error';

/**
 * 項目に紐付かない形式の誤り（400 `bad_request`、JSON として読めないなど）のクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class BadRequestError extends AppError {
  readonly kind = 'bad_request';

  /**
   * コンストラクタです。
   *
   * @param message - エラーの説明
   * @param options - 原因のエラー
   */
  constructor(message?: string, options?: { cause?: unknown }) {
    super('bad_request', message, options);
  }
}
