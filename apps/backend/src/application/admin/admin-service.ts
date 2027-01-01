/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ApprovalChannel, ApprovalResult, StaffRole } from '@cloop/shared';

import { StaffApprovalCondition } from '../../domain/admin/condition/staff-approval-condition';
import { StaffCondition } from '../../domain/admin/condition/staff-condition';
import type { Staff } from '../../domain/admin/entity/staff';
import { StaffApproval } from '../../domain/admin/entity/staff-approval';
import type { StaffApprovalRepository } from '../../domain/admin/repository/staff-approval-repository';
import type { StaffRepository } from '../../domain/admin/repository/staff-repository';
import { ConflictError } from '../../errors/conflict-error';
import { InsufficientRoleError } from '../../errors/insufficient-role-error';
import { NotFoundError } from '../../errors/not-found-error';
import { UnauthenticatedError } from '../../errors/unauthenticated-error';
import type { Logger } from '../../support/logging/logger';

/** Service の依存。 */
export type AdminServiceDeps = {
  accounts: StaffRepository;
  approvals: StaffApprovalRepository;
  now: () => Date;
  logger: Logger;
};

/**
 * 管理サイトのアカウント・利用承認の Service クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminService {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存
   */
  constructor(private readonly deps: AdminServiceDeps) {}

  /**
   * 現在の日時を返します。
   *
   * @returns 現在の日時
   */
  now(): Date {
    return this.deps.now();
  }

  /**
   * ロガーを返します。
   *
   * @returns ロガー
   */
  get logger(): Logger {
    return this.deps.logger;
  }

  /**
   * アカウントを ID で返します。
   *
   * @param accountId - アカウントの ID
   * @returns アカウント。
   * 無ければ null
   */
  findById(accountId: number): Promise<Staff | null> {
    return this.deps.accounts.findById(new StaffCondition({ id: accountId }));
  }

  /**
   * Google の利用者 ID のアカウントを返します。
   *
   * @param googleUserId - Google の利用者 ID
   * @returns アカウント。
   * 無ければ null
   */
  async findByGoogleUserId(googleUserId: string): Promise<Staff | null> {
    const [account] = await this.deps.accounts.findByCondition(new StaffCondition({ googleUserId }));
    return account ?? null;
  }

  /**
   * Google の利用者 ID のアカウントを返し、トランザクションの終わりまで行をロックします。
   * ログインの記録が、同時に行われた承認・拒否を古い値で上書きしないようにします。
   *
   * @param googleUserId - Google の利用者 ID
   * @returns アカウント。
   * 無ければ null
   */
  async lockByGoogleUserId(googleUserId: string): Promise<Staff | null> {
    const account = await this.findByGoogleUserId(googleUserId);
    if (account === null) return null;
    return this.deps.accounts.lockById(new StaffCondition({ id: account.requiredId }));
  }

  /**
   * メールアドレスのアカウントを 1 件返し、トランザクションの終わりまで行をロックします。
   *
   * @param email - メールアドレス
   * @returns アカウント
   * @throws NotFoundError アカウントが無い・1 つに決まらないとき
   */
  async lockByEmail(email: string): Promise<Staff> {
    const accounts = await this.deps.accounts.findByCondition(new StaffCondition({ email }));
    const [account] = accounts;
    if (account === undefined || accounts.length > 1) throw new NotFoundError('not_found', 'account_not_unique');
    const locked = await this.deps.accounts.lockById(new StaffCondition({ id: account.requiredId }));
    if (locked === null) throw new NotFoundError();
    return locked;
  }

  /**
   * アカウントを登録します。
   *
   * @param account - 登録するアカウント
   * @returns ID の入ったアカウント
   */
  register(account: Staff): Promise<Staff> {
    return this.deps.accounts.create(account);
  }

  /**
   * アカウントを更新します。
   *
   * @param account - 更新するアカウント
   */
  save(account: Staff): Promise<void> {
    return this.deps.accounts.update(account);
  }

  /**
   * ログイン中のアカウント（利用申請中・利用中）を返します。
   *
   * @param accountId - ログイン状態のアカウントの ID
   * @returns アカウント
   * @throws UnauthenticatedError アカウントが無い・拒否・停止されたとき
   */
  async findLoginAccount(accountId: number): Promise<Staff> {
    const account = await this.findById(accountId);
    if (account === null) throw new UnauthenticatedError('staff_not_found');
    if (!account.canLogin) throw new UnauthenticatedError('staff_not_active');
    return account;
  }

  /**
   * ログイン中のアカウントが、指定した権限以上の操作をできるかを確かめます。
   *
   * @param accountId - ログイン状態のアカウントの ID
   * @param role - 操作に要る権限
   * @returns アカウント
   * @throws UnauthenticatedError アカウントが無い・拒否・停止されたとき
   * @throws InsufficientRoleError 権限が足りないとき
   */
  async requireRole(accountId: number, role: StaffRole): Promise<Staff> {
    const account = await this.findLoginAccount(accountId);
    if (!account.can(role)) throw new InsufficientRoleError(role);
    return account;
  }

  /**
   * メールアドレスの、利用中の Administrator を返します（チャットからの承認の承認者の確認）。
   *
   * @param email - メールアドレス
   * @returns 利用中の Administrator。
   * 無ければ null
   */
  async findAdministratorByEmail(email: string): Promise<Staff | null> {
    const accounts = await this.deps.accounts.findByCondition(
      new StaffCondition({ email, role: 'administrator', status: 'active' }),
    );
    return accounts[0] ?? null;
  }

  /**
   * 条件に合うアカウントの、1 ページと全件数を返します。
   *
   * @param condition - 検索条件（`limit`・`page` を含む）
   * @returns そのページのアカウントと全件数
   */
  async list(condition: StaffCondition): Promise<{ accounts: Staff[]; total: number }> {
    const [accounts, total] = await Promise.all([
      this.deps.accounts.findByCondition(condition),
      this.deps.accounts.countByCondition(condition),
    ]);
    return { accounts, total };
  }

  /**
   * 利用申請を承認・拒否し、承認の記録を残します（トランザクションの中で呼びます）。
   *
   * @param targetId - 承認・拒否するアカウントの ID
   * @param result - 承認・拒否
   * @param approver - 承認者（最初の Administrator の登録のコマンドは null）
   * @param channel - 操作した場所
   * @returns 承認・拒否したあとのアカウント
   * @throws NotFoundError アカウントが無いとき
   * @throws ConflictError 利用申請中でないとき（already_decided）
   */
  async decide(
    targetId: number,
    result: ApprovalResult,
    approver: Staff | null,
    channel: ApprovalChannel,
  ): Promise<Staff> {
    const target = await this.deps.accounts.lockById(new StaffCondition({ id: targetId }));
    if (target === null) throw new NotFoundError();
    // 管理サイトと Slack で同時に押しても、先に決めた方だけを残す
    if (target.status !== 'pending') throw new ConflictError('already_decided');
    const now = this.now();
    if (result === 'approved') target.approve(now);
    else target.reject(now);
    await this.deps.accounts.update(target);
    await this.recordApproval(target, result, approver, channel, now);
    return target;
  }

  /**
   * 承認の記録を残します。
   *
   * @param target - 承認・拒否したアカウント
   * @param result - 承認・拒否
   * @param approver - 承認者（最初の Administrator の登録のコマンドは null）
   * @param channel - 操作した場所
   * @param now - 承認日時
   */
  async recordApproval(
    target: Staff,
    result: ApprovalResult,
    approver: Staff | null,
    channel: ApprovalChannel,
    now: Date,
  ): Promise<void> {
    await this.deps.approvals.create(
      new StaffApproval({
        id: null,
        staffId: target.requiredId,
        result,
        approverStaffId: approver?.requiredId ?? null,
        channel,
        decidedAt: now,
        createdAt: now,
      }),
    );
    this.logger.info('staff_decided', {
      account_id: target.requiredId,
      result,
      approver_id: approver?.requiredId ?? null,
      channel,
    });
  }

  /**
   * アカウントの最後の利用承認の記録を返します。
   *
   * @param accountId - アカウントの ID
   * @returns 最後の記録。
   * 無ければ null
   */
  async findLastApproval(accountId: number): Promise<StaffApproval | null> {
    const approvals = await this.deps.approvals.findByCondition(new StaffApprovalCondition({ staffId: accountId }));
    return approvals.at(-1) ?? null;
  }

  /**
   * 利用中の Administrator がいるかを返します（トランザクションの中で呼びます）。
   * 利用中のアカウントの範囲をロックし、最初の Administrator の登録が同時に 2 つ通らないようにします（後の方は待つか、デッドロックで失敗する）。
   *
   * @returns いれば true
   */
  async hasAdministrator(): Promise<boolean> {
    const accounts = await this.deps.accounts.findByCondition(
      new StaffCondition({ role: 'administrator', status: 'active', forUpdate: true }),
    );
    return accounts.length > 0;
  }
}
