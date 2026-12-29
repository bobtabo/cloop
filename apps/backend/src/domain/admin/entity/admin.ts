/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { assign } from '../../../support/mappers/assign';
import type { AdminIdentity } from '../valueobject/admin-authorization';

/** 管理者の列（admins）。 */
export type AdminFields = {
  /** 未登録は null。 */
  id: number | null;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

/**
 * 管理者（admins の 1 行）のエンティティクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class Admin {
  id!: number | null;
  email!: string;
  name!: string | null;
  avatarUrl!: string | null;
  lastLoginAt!: Date | null;
  createdAt!: Date;
  updatedAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 列の値
   */
  constructor(fields: AdminFields) {
    assign(this, fields);
  }

  /**
   * ログインを記録します。
   * Google のプロフィールの名前・アバター URL と、最終ログイン日時を上書きします。
   *
   * @param identity - Google で確かめた管理者の情報
   * @param now - 現在の日時
   */
  recordLogin(identity: AdminIdentity, now: Date): void {
    this.name = identity.name;
    this.avatarUrl = identity.avatarUrl;
    this.lastLoginAt = now;
    this.updatedAt = now;
  }

  /**
   * 画面に出す名前を返します。
   * 名前が無ければ、メールアドレスを返します。
   *
   * @returns 画面に出す名前
   */
  get displayName(): string {
    return this.name ?? this.email;
  }

  /**
   * 登録済みの ID を返します。
   *
   * @returns 管理者の ID
   * @throws Error 未登録のとき（呼び出しの誤り）
   */
  get requiredId(): number {
    if (this.id === null) throw new Error('未登録の管理者です');
    return this.id;
  }
}
