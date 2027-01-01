/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { UserStatus } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';

/** ユーザーの列（users）。 */
export type UserFields = {
  /** 未登録は null。 */
  id: number | null;
  /** 利用状態（利用中・利用停止）。 */
  status: UserStatus;
  createdAt: Date;
  updatedAt: Date;
};

/**
 * ユーザー（users の 1 行）のエンティティクラスです。
 * メールアドレスなどは連携（UserProvider）に持ちます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class User {
  id!: number | null;
  status!: UserStatus;
  createdAt!: Date;
  updatedAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 列の値
   */
  constructor(fields: UserFields) {
    assign(this, fields);
  }

  /**
   * 新しいユーザー（未登録）を作ります。
   *
   * @param now - 現在の日時
   * @returns 未登録のユーザー
   */
  static create(now: Date): User {
    return new User({ id: null, status: 'active', createdAt: now, updatedAt: now });
  }

  /**
   * 登録済みの ID を返します。
   *
   * @returns ユーザー ID
   * @throws Error 未登録のとき（呼び出しの誤り）
   */
  get requiredId(): number {
    if (this.id === null) throw new Error('未登録のユーザーです');
    return this.id;
  }

  /**
   * 利用停止にします。
   *
   * @param now - 現在の日時
   */
  suspend(now: Date): void {
    this.status = 'suspended';
    this.updatedAt = now;
  }

  /**
   * 利用停止を解除します。
   *
   * @param now - 現在の日時
   */
  unsuspend(now: Date): void {
    this.status = 'active';
    this.updatedAt = now;
  }
}
