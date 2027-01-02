/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { StaffStatus, StaffRole } from '@cloop/shared';

import type { ChatMessageRef } from '../../notification/valueobject/chat-message-ref';
import { assign } from '../../../support/mappers/assign';
import type { AdminIdentity } from '../valueobject/admin-identity';

/** 管理サイトのアカウントの列（staffs）。 */
export type StaffFields = {
  /** 未登録は null。 */
  id: number | null;
  googleUserId: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  role: StaffRole;
  status: StaffStatus;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  /** 拒否したアカウントに、再申請を許可したか。 */
  reapplyAllowed: boolean;
  /** 論理削除した日時（削除していなければ null）。 */
  deletedAt: Date | null;
  /** 利用申請を通知したチャットのチャンネルの ID（通知していなければ null）。 */
  approvalMessageChannel: string | null;
  /** 利用申請を通知したチャットのメッセージの ID（通知していなければ null）。 */
  approvalMessageId: string | null;
};

/** 権限の強さ（大きいほど強い）。 */
const ROLE_LEVEL: Record<StaffRole, number> = { guest: 0, operator: 1, administrator: 2 };

/**
 * 管理サイトのアカウント（staffs の 1 行）のエンティティクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class Staff {
  id!: number | null;
  googleUserId!: string;
  email!: string;
  name!: string | null;
  avatarUrl!: string | null;
  role!: StaffRole;
  status!: StaffStatus;
  lastLoginAt!: Date | null;
  createdAt!: Date;
  updatedAt!: Date;
  reapplyAllowed!: boolean;
  deletedAt!: Date | null;
  approvalMessageChannel!: string | null;
  approvalMessageId!: string | null;

  /**
   * コンストラクタです。
   *
   * @param fields - 列の値
   */
  constructor(fields: StaffFields) {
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
  static register(identity: AdminIdentity, email: string, now: Date): Staff {
    return new Staff({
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
      reapplyAllowed: false,
      deletedAt: null,
      approvalMessageChannel: null,
      approvalMessageId: null,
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
   * 権限を変えます（利用中のアカウントだけ）。
   *
   * @param role - 変えたあとの権限
   * @param now - 現在の日時
   */
  changeRole(role: StaffRole, now: Date): void {
    this.role = role;
    this.updatedAt = now;
  }

  /**
   * アカウントを論理削除します（退職したメンバーなど）。
   * 削除したアカウントは、ログインできません。
   *
   * @param now - 現在の日時
   */
  delete(now: Date): void {
    this.deletedAt = now;
    this.updatedAt = now;
  }

  /**
   * 拒否したアカウントに、再申請を許可します。
   * 利用状態は変えず、次のログインで利用申請中に戻します。
   *
   * @param now - 現在の日時
   */
  allowReapply(now: Date): void {
    this.reapplyAllowed = true;
    this.updatedAt = now;
  }

  /**
   * 再申請を許可したアカウントが、もう一度利用申請できるかを返します。
   *
   * @returns 再申請できれば true
   */
  get canReapply(): boolean {
    return this.deletedAt === null && this.status === 'rejected' && this.reapplyAllowed;
  }

  /**
   * 利用申請中に戻します（権限 guest、再申請の許可は使ったので戻す）。
   *
   * @param now - 現在の日時
   */
  reapply(now: Date): void {
    this.role = 'guest';
    this.status = 'pending';
    this.reapplyAllowed = false;
    // 前の申請の通知は書き換えない（新しい申請を、また通知する）
    this.approvalMessageChannel = null;
    this.approvalMessageId = null;
    this.updatedAt = now;
  }

  /**
   * 利用申請を通知したチャットのメッセージを覚えます（承認・拒否・削除のとき、書き換える）。
   *
   * @param message - 通知したメッセージ
   */
  rememberApprovalMessage(message: ChatMessageRef): void {
    this.approvalMessageChannel = message.channel;
    this.approvalMessageId = message.messageId;
  }

  /**
   * 利用申請を通知したチャットのメッセージを返します。
   *
   * @returns 通知したメッセージ（通知していなければ null）
   */
  get approvalMessage(): ChatMessageRef | null {
    if (this.approvalMessageChannel === null || this.approvalMessageId === null) return null;
    return { channel: this.approvalMessageChannel, messageId: this.approvalMessageId };
  }

  /**
   * 管理サイトにログインできるか（削除していない、利用申請中・利用中）を返します。
   *
   * @returns ログインできれば true
   */
  get canLogin(): boolean {
    return this.deletedAt === null && (this.status === 'pending' || this.status === 'active');
  }

  /**
   * 指定した権限以上の操作ができるかを返します。
   * guest より上の権限が要る操作は、利用中のアカウントだけができます。
   *
   * @param role - 操作に要る権限
   * @returns できれば true
   */
  can(role: StaffRole): boolean {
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
