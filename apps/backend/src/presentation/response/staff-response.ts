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
      pager: StaffResponse.pager(vo),
    };
  }

  /**
   * 操作の履歴の 1 ページを、API の形にします。
   *
   * @param vo - 操作の履歴の 1 ページ
   * @returns 応答の本文
   */
  static operations(vo: StaffOperationListVo) {
    const accounts = new Map(vo.accounts.map((account) => [account.requiredId, account]));
    return {
      data: vo.operations.map((row) => {
        const staff = accounts.get(row.staffId);
        const operator = row.operatorStaffId === null ? undefined : accounts.get(row.operatorStaffId);
        return toSnakeCase(
          {
            id: row.requiredId,
            staff: { id: row.staffId, name: staff?.name ?? null, email: staff?.email ?? '' },
            operation: row.operation,
            fromRole: row.fromRole,
            toRole: row.toRole,
            operatorName: operator?.displayName ?? null,
            channel: row.channel,
            operatedAt: row.operatedAt,
          },
          { formatDate: toJstDateTime },
        );
      }),
      pager: StaffResponse.pager(vo),
    };
  }

  /**
   * ページの情報を、API の形にします。
   *
   * @param vo - 件数・ページ番号・1 ページの件数
   * @returns ページの情報
   */
  private static pager(vo: { total: number; page: number; limit: number }) {
    return {
      current_page: vo.page,
      last_page: Math.max(Math.ceil(vo.total / vo.limit), 1),
      per_page: vo.limit,
      total: vo.total,
    };
  }
}
