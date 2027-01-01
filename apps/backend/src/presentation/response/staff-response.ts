/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { toJstDateTime } from '@cloop/shared';

import type { Staff } from '../../domain/admin/entity/staff';
import type { StaffListVo } from '../../domain/admin/valueobject/staff-list-vo';
import { StaffVo } from '../../domain/admin/valueobject/staff-vo';
import { toSnakeCase } from '../../support/mappers/case';

/**
 * 管理サイトのアカウントの Response クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StaffResponse {
  /**
   * アカウントの応答を作ります。
   *
   * @param account - アカウント
   * @returns 応答の本文
   */
  static account(account: Staff) {
    return toSnakeCase(StaffVo.of(account), { formatDate: toJstDateTime });
  }

  /**
   * アカウントの一覧の応答を作ります。
   *
   * @param vo - アカウントの一覧
   * @returns 応答の本文
   */
  static list(vo: StaffListVo) {
    return {
      data: vo.accounts.map((account) => StaffResponse.account(account)),
      pager: {
        current_page: vo.page,
        last_page: Math.max(Math.ceil(vo.total / vo.limit), 1),
        per_page: vo.limit,
        total: vo.total,
      },
    };
  }
}
