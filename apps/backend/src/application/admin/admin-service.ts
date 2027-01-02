/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ApprovalChannel, ApprovalResult, StaffOperationType, StaffRole } from '@cloop/shared';

import { StaffCondition } from '../../domain/admin/condition/staff-condition';
import { StaffOperationCondition } from '../../domain/admin/condition/staff-operation-condition';
import type { Staff } from '../../domain/admin/entity/staff';
import { StaffOperation } from '../../domain/admin/entity/staff-operation';
import type { StaffOperationRepository } from '../../domain/admin/repository/staff-operation-repository';
import type { StaffRepository } from '../../domain/admin/repository/staff-repository';
import type { JobQueue } from '../../domain/job/gateway/job-queue';
import type { ApprovalMessageState } from '../../domain/notification/valueobject/approval-message-state';
import { ConflictError } from '../../errors/conflict-error';
import { InsufficientRoleError } from '../../errors/insufficient-role-error';
import { NotFoundError } from '../../errors/not-found-error';
import { UnauthenticatedError } from '../../errors/unauthenticated-error';
import type { Logger } from '../../support/logging/logger';
import { serializeError } from '../../support/logging/serialize-error';

/** Service の依存。 */
export type AdminServiceDeps = {
  accounts: StaffRepository;
  operations: StaffOperationRepository;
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
   * @throws UnauthenticatedError アカウントが無い・拒否されたとき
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
   * @throws UnauthenticatedError アカウントが無い・拒否されたとき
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
      new StaffCondition({ email, role: 'administrator', status: 'active', excludeDeleted: true }),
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
   * @throws NotFoundError アカウントが無い・削除したとき
   * @throws ConflictError 利用申請中でないとき（already_decided）
   */
  async decide(
    targetId: number,
    result: ApprovalResult,
    approver: Staff | null,
    channel: ApprovalChannel,
  ): Promise<Staff> {
    const target = await this.deps.accounts.lockById(new StaffCondition({ id: targetId, excludeDeleted: true }));
    if (target === null) throw new NotFoundError();
    // 管理サイトと Slack で同時に押しても、先に決めた方だけを残す
    if (target.status !== 'pending') throw new ConflictError('already_decided');
    const now = this.now();
    if (result === 'approved') target.approve(now);
    else target.reject(now);
    await this.deps.accounts.update(target);
    await this.recordOperation(target, result, approver, channel, now);
    return target;
  }

  /**
   * アカウントへの操作の記録を残します。
   *
   * @param target - 操作されたアカウント
   * @param operation - 操作
   * @param operator - 操作したアカウント（最初の Administrator の登録のコマンドは null）
   * @param channel - 操作した場所
   * @param now - 操作日時
   * @param roles - 権限の変更のときの、変える前と変えたあとの権限
   */
  async recordOperation(
    target: Staff,
    operation: StaffOperationType,
    operator: Staff | null,
    channel: ApprovalChannel,
    now: Date,
    roles: { fromRole: StaffRole; toRole: StaffRole } | null = null,
  ): Promise<void> {
    await this.deps.operations.create(
      new StaffOperation({
        id: null,
        staffId: target.requiredId,
        operation,
        fromRole: roles?.fromRole ?? null,
        toRole: roles?.toRole ?? null,
        operatorStaffId: operator?.requiredId ?? null,
        channel,
        operatedAt: now,
        createdAt: now,
      }),
    );
    this.logger.info('staff_operated', {
      account_id: target.requiredId,
      operation,
      operator_id: operator?.requiredId ?? null,
      channel,
    });
  }

  /**
   * アカウントの最後の利用承認（承認・拒否）の記録を返します。
   *
   * @param accountId - アカウントの ID
   * @returns 最後の記録。
   * 無ければ null
   */
  async findLastApproval(accountId: number): Promise<StaffOperation | null> {
    const operations = await this.deps.operations.findByCondition(new StaffOperationCondition({ staffId: accountId }));
    return operations.find((row) => row.operation === 'approved' || row.operation === 'rejected') ?? null;
  }

  /**
   * 決まった利用申請の、チャットの通知を書き換える内容を返します。
   * 決まったあとに削除したときは、承認・拒否の結果を返します。
   *
   * @param account - アカウント
   * @returns 書き換える内容（まだ決まっていない・記録が無ければ null）
   */
  async approvalMessageState(account: Staff): Promise<ApprovalMessageState | null> {
    const operations = await this.deps.operations.findByCondition(
      new StaffOperationCondition({ staffId: account.requiredId }),
    );
    // 今の申請への操作だけを見る（新しい順に、再申請したあとは、再申請の許可より前が前の申請）
    // 許可しただけでまだ再申請していなければ、拒否の結果のまま
    const boundary = account.reapplyAllowed ? -1 : operations.findIndex((row) => row.operation === 'reapply_allowed');
    const current = boundary === -1 ? operations : operations.slice(0, boundary);
    // 決まったあとに削除しても、承認・拒否の結果を出す（削除は、利用申請中に削除したときだけ）
    const decision = current.find((row) => row.operation === 'approved' || row.operation === 'rejected');
    const last =
      decision ?? (account.deletedAt === null ? undefined : current.find((row) => row.operation === 'deleted'));
    if (last === undefined) return null;
    const deleted = last.operation === 'deleted';
    const [operator] = last.operatorStaffId === null ? [] : await this.findByIds([last.operatorStaffId]);
    const operatorName = operator?.displayName ?? '';
    if (deleted) {
      return { kind: 'deleted', accountName: account.displayName, operatorName, deletedAt: last.operatedAt };
    }
    return {
      kind: 'decided',
      result: last.operation === 'approved' ? 'approved' : 'rejected',
      accountName: account.displayName,
      approverName: operatorName,
      decidedAt: last.operatedAt,
    };
  }

  /**
   * 管理サイトで決めた利用申請を、チャットの通知に反映するよう頼みます（トランザクションの外で呼びます）。
   * 通知していないアカウントは頼みません。
   * 頼めなくても、決めたことは取り消しません（通知のボタンを押しても、決まったことを知らせる）。
   *
   * @param account - 承認・拒否・削除したアカウント
   * @param queue - ジョブのキュー
   */
  async requestApprovalMessageUpdate(
    account: Staff,
    queue: Pick<JobQueue, 'sendApprovalMessageUpdate'>,
  ): Promise<void> {
    if (account.approvalMessage === null) return;
    try {
      await queue.sendApprovalMessageUpdate({ kind: 'approval_message_update', accountId: account.requiredId });
    } catch (error) {
      this.logger.warn('approval_message_update_not_queued', {
        account_id: account.requiredId,
        error: serializeError(error),
      });
    }
  }

  /**
   * アカウントの何回目の利用申請かを返します（再申請の許可の回数、前の申請への通知を見分ける）。
   *
   * @param accountId - アカウントの ID
   * @returns 再申請の許可の回数
   */
  async applicationGeneration(accountId: number): Promise<number> {
    const operations = await this.deps.operations.findByCondition(
      new StaffOperationCondition({ staffId: accountId, operation: 'reapply_allowed' }),
    );
    return operations.length;
  }

  /**
   * アカウントの行をロックして返します（削除したアカウントも返す、トランザクションの中で呼びます）。
   *
   * @param accountId - アカウントの ID
   * @returns アカウント（無ければ null）
   */
  lockById(accountId: number): Promise<Staff | null> {
    return this.deps.accounts.lockById(new StaffCondition({ id: accountId }));
  }

  /**
   * 日時よりあとに、アカウントに再申請を許可したかを返します（前の申請への操作の再配信を見分ける）。
   *
   * @param accountId - アカウントの ID
   * @param at - 日時
   * @returns 許可していれば true
   */
  async reapplyAllowedAfter(accountId: number, at: Date): Promise<boolean> {
    const [last] = await this.deps.operations.findByCondition(
      new StaffOperationCondition({ staffId: accountId, operation: 'reapply_allowed', limit: 1 }),
    );
    return last !== undefined && last.operatedAt.getTime() > at.getTime();
  }

  /**
   * 操作の記録の 1 ページと全件数を返します。
   *
   * @param condition - 検索条件（`limit`・`page` を含む）
   * @returns そのページの記録と全件数
   */
  async listOperations(condition: StaffOperationCondition): Promise<{ operations: StaffOperation[]; total: number }> {
    const [operations, total] = await Promise.all([
      this.deps.operations.findByCondition(condition),
      this.deps.operations.countByCondition(condition),
    ]);
    return { operations, total };
  }

  /**
   * ID のアカウントを返します（論理削除したアカウントも含む、操作の記録の名前に使う）。
   *
   * @param ids - アカウントの ID
   * @returns アカウントの一覧
   */
  findByIds(ids: readonly number[]): Promise<Staff[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.deps.accounts.findByCondition(new StaffCondition({ ids }));
  }

  /**
   * 操作する相手のアカウントをロックして返します（削除したアカウントは無いものとする、トランザクションの中で呼びます）。
   *
   * @param targetId - 相手のアカウントの ID
   * @param operator - 操作するアカウント
   * @returns 相手のアカウント
   * @throws NotFoundError アカウントが無い・削除したとき
   * @throws ConflictError 自分自身のとき（self_operation）
   */
  async lockTarget(targetId: number, operator: Staff): Promise<Staff> {
    const target = await this.deps.accounts.lockById(new StaffCondition({ id: targetId, excludeDeleted: true }));
    if (target === null) throw new NotFoundError();
    if (target.requiredId === operator.requiredId) throw new ConflictError('self_operation');
    return target;
  }

  /**
   * 相手が最後の利用中の Administrator なら、権限を下げる・削除する操作を止めます（トランザクションの中で呼びます）。
   * 利用中の Administrator の範囲をロックし、2 人を同時に下げて 0 人にならないようにします。
   *
   * @param target - 相手のアカウント
   * @throws ConflictError 最後の利用中の Administrator のとき（last_administrator）
   */
  async keepLastAdministrator(target: Staff): Promise<void> {
    if (target.role !== 'administrator' || target.status !== 'active') return;
    const administrators = await this.deps.accounts.findByCondition(
      new StaffCondition({ role: 'administrator', status: 'active', excludeDeleted: true, forUpdate: true }),
    );
    if (administrators.length <= 1) throw new ConflictError('last_administrator');
  }

  /**
   * 利用中の Administrator がいるかを返します（トランザクションの中で呼びます）。
   * 利用中のアカウントの範囲をロックし、最初の Administrator の登録が同時に 2 つ通らないようにします（後の方は待つか、デッドロックで失敗する）。
   *
   * @returns いれば true
   */
  async hasAdministrator(): Promise<boolean> {
    const accounts = await this.deps.accounts.findByCondition(
      new StaffCondition({ role: 'administrator', status: 'active', excludeDeleted: true, forUpdate: true }),
    );
    return accounts.length > 0;
  }
}
