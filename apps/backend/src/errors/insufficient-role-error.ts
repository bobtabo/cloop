/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ManagementRole } from '@cloop/shared';

import { AppError } from '../support/errors/app-error';

/**
 * 管理サイトのアカウントの権限が足りないときのエラークラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class InsufficientRoleError extends AppError {
  readonly kind = 'forbidden';

  /**
   * コンストラクタです。
   *
   * @param required - 操作に要る権限
   */
  constructor(readonly required: ManagementRole) {
    super('insufficient_role', `要る権限：${required}`);
  }
}
