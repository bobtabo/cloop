/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { toJstDateTime } from '@cloop/shared';

import type { AdminUserListVo } from '../../domain/user/valueobject/admin-user-list-vo';
import type { AdminUserVo } from '../../domain/user/valueobject/admin-user-vo';
import type { UserOperationListVo } from '../../domain/user/valueobject/user-operation-list-vo';
import { toSnakeCase } from '../../support/mappers/case';
import { PagerResponse } from './pager-response';

/**
 * 管理サイトのユーザー管理の Response クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminUserResponse {
  /**
   * 利用者（一覧の 1 件・詳細）を、API の形にします。
   *
   * @param vo - 利用者
   * @returns 応答の本文
   */
  static user(vo: AdminUserVo) {
    return toSnakeCase(vo, { formatDate: toJstDateTime });
  }

  /**
   * 利用者の一覧の 1 ページを、API の形にします。
   *
   * @param vo - 利用者の一覧の 1 ページ
   * @returns 応答の本文
   */
  static list(vo: AdminUserListVo) {
    return {
      data: vo.users.map((user) => AdminUserResponse.user(user)),
      pager: PagerResponse.of(vo),
      counts: vo.counts,
    };
  }

  /**
   * 利用者への操作の履歴の 1 ページを、API の形にします。
   *
   * @param vo - 操作の履歴の 1 ページ
   * @returns 応答の本文
   */
  static operations(vo: UserOperationListVo) {
    return {
      data: vo.operations.map((operation) => toSnakeCase(operation, { formatDate: toJstDateTime })),
      pager: PagerResponse.of(vo),
    };
  }
}
