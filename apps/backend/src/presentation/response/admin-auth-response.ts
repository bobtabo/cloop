/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ManagementAccountMeVo } from '../../domain/admin/valueobject/management-account-me-vo';
import { toSnakeCase } from '../../support/mappers/case';

/**
 * 管理サイトの認証の Response クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminAuthResponse {
  /**
   * ログイン中のアカウントの応答を作ります。
   *
   * @param vo - ログイン中のアカウント
   * @returns 応答の本文
   */
  static me(vo: ManagementAccountMeVo) {
    return toSnakeCase(vo);
  }
}
