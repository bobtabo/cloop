/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ManagementAccountStatus, ManagementRole } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';
import type { AdminIdentity } from '../valueobject/admin-identity';

/** 管理サイトのアカウントの列（management_accounts）。 */
export type ManagementAccountFields = {
  /** 未登録は null。 */
  id: number | null;
  googleUserId: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  role: ManagementRole;
  status: ManagementAccountStatus;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

/** 権限の強さ（大きいほど強い）。 */
const ROLE_LEVEL: Record<ManagementRole, number> = { guest: 0, operator: 1, administrator: 2 };

/**
 * 管理サイトのアカウント（management_accounts の 1 行）のエンティティクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ManagementAccount {
  id!: number | null;
  googleUserId!: string;
  email!: string;
  name!: string | null;
  avatarUrl!: string | null;
  role!: ManagementRole;
  status!: ManagementAccountStatus;
  lastLoginAt!: Date | null;
  createdAt!: Date;
  updatedAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 列の値
   */
  constructor(fields: ManagementAccountFields) {
    assign(this, fields);
  }

  /**
   * 初回ログインのアカウント（未登録、権限 guest・利用申請中）を作ります。
   *
   * @param identity - Google で確かめたアカウントの情報
   * @param email - Google が確かめたメールアドレス
   * @param now - 現在の日時
   * @returns 未登録のアカウント
   */
  static register(identity: AdminIdentity, email: string, now: Date): ManagementAccount {
    return new ManagementAccount({
      id: null,
      googleUserId: identity.googleUserId,
      email,
      name: identity.name,
      avatarUrl: identity.avatarUrl,
      role: 'guest',
      status: 'pending',
      lastLoginAt: now,
      createdAt: now,
      updatedAt: now,
    });
  }

  /**
   * ログインを記録します。
   * Google のメールアドレス・名前・アバター URL と、最終ログイン日時を上書きします。
   *
   * @param identity - Google で確かめたアカウントの情報
   * @param email - Google が確かめたメールアドレス
   * @param now - 現在の日時
   */
  recordLogin(identity: AdminIdentity, email: string, now: Date): void {
    this.email = email;
    this.name = identity.name;
    this.avatarUrl = identity.avatarUrl;
    this.lastLoginAt = now;
    this.updatedAt = now;
  }

  /**
   * 利用申請を承認します（権限 operator・利用中）。
   *
   * @param now - 現在の日時
   */
  approve(now: Date): void {
    this.role = 'operator';
    this.status = 'active';
    this.updatedAt = now;
  }

  /**
   * 利用申請を拒否します（権限は guest のまま）。
   *
   * @param now - 現在の日時
   */
  reject(now: Date): void {
    this.status = 'rejected';
    this.updatedAt = now;
  }

  /**
   * 最初の Administrator にします（権限 administrator・利用中）。
   *
   * @param now - 現在の日時
   */
  promoteToAdministrator(now: Date): void {
    this.role = 'administrator';
    this.status = 'active';
    this.updatedAt = now;
  }

  /**
   * 管理サイトにログインできるか（利用申請中・利用中）を返します。
   *
   * @returns ログインできれば true
   */
  get canLogin(): boolean {
    return this.status === 'pending' || this.status === 'active';
  }

  /**
   * 指定した権限以上の操作ができるかを返します。
   * guest より上の権限が要る操作は、利用中のアカウントだけができます。
   *
   * @param role - 操作に要る権限
   * @returns できれば true
   */
  can(role: ManagementRole): boolean {
    if (!this.canLogin) return false;
    if (role !== 'guest' && this.status !== 'active') return false;
    return ROLE_LEVEL[this.role] >= ROLE_LEVEL[role];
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
   * @returns アカウントの ID
   * @throws Error 未登録のとき（呼び出しの誤り）
   */
  get requiredId(): number {
    if (this.id === null) throw new Error('未登録のアカウントです');
    return this.id;
  }
}
