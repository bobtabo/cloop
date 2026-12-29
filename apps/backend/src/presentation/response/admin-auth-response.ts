/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AdminMeVo } from '../../domain/admin/valueobject/admin-me-vo';
import { toSnakeCase } from '../../support/mappers/case';

/**
 * 管理者の認証の Response クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminAuthResponse {
  /**
   * ログイン中の管理者の応答を返します。
   *
   * @param vo - ログイン中の管理者
   * @returns 応答の本文
   */
  static me(vo: AdminMeVo) {
    return toSnakeCase(vo);
  }
}
