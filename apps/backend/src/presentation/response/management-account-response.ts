/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { toJstDateTime } from '@cloop/shared';

import type { ManagementAccount } from '../../domain/admin/entity/management-account';
import type { ManagementAccountListVo } from '../../domain/admin/valueobject/management-account-list-vo';
import { ManagementAccountVo } from '../../domain/admin/valueobject/management-account-vo';
import { toSnakeCase } from '../../support/mappers/case';

/**
 * 管理サイトのアカウントの Response クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ManagementAccountResponse {
  /**
   * アカウントの応答を作ります。
   *
   * @param account - アカウント
   * @returns 応答の本文
   */
  static account(account: ManagementAccount) {
    return toSnakeCase(ManagementAccountVo.of(account), { formatDate: toJstDateTime });
  }

  /**
   * アカウントの一覧の応答を作ります。
   *
   * @param vo - アカウントの一覧
   * @returns 応答の本文
   */
  static list(vo: ManagementAccountListVo) {
    return {
      data: vo.accounts.map((account) => ManagementAccountResponse.account(account)),
      pager: {
        current_page: vo.page,
        last_page: Math.max(Math.ceil(vo.total / vo.limit), 1),
        per_page: vo.limit,
        total: vo.total,
      },
    };
  }
}
