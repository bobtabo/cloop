/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { toJstDateTime } from '@cloop/shared';

import type { Staff } from '../../domain/admin/entity/staff';
import type { StaffListVo } from '../../domain/admin/valueobject/staff-list-vo';
import type { StaffOperationListVo } from '../../domain/admin/valueobject/staff-operation-list-vo';
import { StaffVo } from '../../domain/admin/valueobject/staff-vo';
import { toSnakeCase } from '../../support/mappers/case';
import { PagerResponse } from './pager-response';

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
      pager: PagerResponse.of(vo),
    };
  }

  /**
   * 操作の履歴の 1 ページを、API の形にします。
   *
   * @param vo - 操作の履歴の 1 ページ
   * @returns 応答の本文
   */
  static operations(vo: StaffOperationListVo) {
    return {
      data: vo.operations.map((operation) => toSnakeCase(operation, { formatDate: toJstDateTime })),
      pager: PagerResponse.of(vo),
    };
  }
}
