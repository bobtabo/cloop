/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { UserOperationType } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';

/** 管理サイトからの利用者への操作の記録の列（user_operations）。 */
export type UserOperationFields = {
  /** 未登録は null。 */
  id: number | null;
  userId: number;
  operation: UserOperationType;
  /** 利用停止の理由（利用停止のときだけ）。 */
  reason: string | null;
  operatorStaffId: number;
  operatedAt: Date;
  createdAt: Date;
};

/**
 * 管理サイトからの利用者への操作の記録（user_operations の 1 行）のエンティティクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserOperation {
  id!: number | null;
  userId!: number;
  operation!: UserOperationType;
  reason!: string | null;
  operatorStaffId!: number;
  operatedAt!: Date;
  createdAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 列の値
   */
  constructor(fields: UserOperationFields) {
    assign(this, fields);
  }

  /**
   * 登録する記録を作ります。
   *
   * @param userId - 操作された利用者のユーザー ID
   * @param operation - 操作
   * @param operatorStaffId - 操作した管理サイトのアカウントの ID
   * @param now - 操作日時
   * @param reason - 利用停止の理由（利用停止のときだけ）
   * @returns 記録
   */
  static record(
    userId: number,
    operation: UserOperationType,
    operatorStaffId: number,
    now: Date,
    reason: string | null = null,
  ): UserOperation {
    return new UserOperation({ id: null, userId, operation, reason, operatorStaffId, operatedAt: now, createdAt: now });
  }

  /**
   * 登録済みの ID を返します。
   *
   * @returns 記録の ID
   * @throws Error 未登録のとき（呼び出しの誤り）
   */
  get requiredId(): number {
    if (this.id === null) throw new Error('未登録の記録です');
    return this.id;
  }
}
