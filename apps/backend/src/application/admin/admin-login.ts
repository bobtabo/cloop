/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ManagementAccount } from '../../domain/admin/entity/management-account';
import { AdminLoginVo } from '../../domain/admin/valueobject/admin-login-vo';
import type { JobQueue } from '../../domain/job/gateway/job-queue';
import { AccountNotActiveError } from '../../errors/account-not-active-error';
import { BusinessRuleError } from '../../errors/business-rule-error';
import { ConflictError } from '../../errors/conflict-error';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import { serializeError } from '../../support/logging/serialize-error';
import type { AdminService } from './admin-service';
import type { AdminLoginDto } from './dto/admin-login-dto';

/**
 * 管理サイトのログインの UseCase クラスです。
 * 初めてのアカウントは、権限 guest・利用申請中で登録し、利用申請を通知します。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminLogin {
  /**
   * コンストラクタです。
   *
   * @param service - 管理サイトのアカウントの Service
   * @param transactions - トランザクションの実行
   * @param jobQueue - 利用申請の通知のキュー
   */
  constructor(
    private readonly service: AdminService,
    private readonly transactions: TransactionRunner,
    private readonly jobQueue: Pick<JobQueue, 'sendApprovalRequest'>,
  ) {}

  /**
   * ログインします。
   *
   * @param dto - 入力の DTO
   * @returns ログインしたアカウント
   * @throws BusinessRuleError Google が確かめたメールアドレスが無いとき（invalid_authorization）
   * @throws AccountNotActiveError 拒否・停止されたアカウントのとき
   */
  async execute(dto: AdminLoginDto): Promise<AdminLoginVo> {
    const { email } = dto.identity;
    // 承認するときに誰の申請かを確かめられないため、メールアドレスを確かめていないアカウントは受け付けない
    if (email === null) throw new BusinessRuleError('invalid_authorization', 'email_not_verified');
    const login = await this.loginOrRegister(dto, email).catch(async (error: unknown) => {
      // 同じアカウントの初回ログインが同時に来たときは、先に登録した方でログインする
      if (error instanceof ConflictError && error.code === 'duplicated_request')
        return this.loginOrRegister(dto, email);
      throw error;
    });
    if (!login.account.canLogin) throw new AccountNotActiveError();
    if (login.isNew) await this.notify(login.account, dto.requestId);
    return login;
  }

  /**
   * 登録済みのアカウントはログインを記録し、初めてのアカウントは登録します。
   *
   * @param dto - 入力の DTO
   * @param email - Google が確かめたメールアドレス
   * @returns ログインの結果
   */
  private loginOrRegister(dto: AdminLoginDto, email: string): Promise<AdminLoginVo> {
    return this.transactions.run(async () => {
      const now = this.service.now();
      const account = await this.service.lockByGoogleUserId(dto.identity.googleUserId);
      if (account === null) {
        const created = await this.service.register(ManagementAccount.register(dto.identity, email, now));
        this.service.logger.info('management_account_registered', { account_id: created.requiredId });
        return new AdminLoginVo({ account: created, isNew: true });
      }
      // 拒否・停止されたアカウントは、ログインを記録しない
      if (!account.canLogin) return new AdminLoginVo({ account, isNew: false });
      account.recordLogin(dto.identity, email, now);
      await this.service.save(account);
      return new AdminLoginVo({ account, isNew: false });
    });
  }

  /**
   * 利用申請を通知します（通知のキューに送れなくても、ログインは続ける）。
   *
   * @param account - 登録したアカウント
   * @param requestId - リクエスト ID
   */
  private async notify(account: ManagementAccount, requestId: string | undefined): Promise<void> {
    try {
      await this.jobQueue.sendApprovalRequest({ kind: 'approval_request', accountId: account.requiredId, requestId });
    } catch (error) {
      this.service.logger.warn('approval_request_enqueue_failed', {
        account_id: account.requiredId,
        error: serializeError(error),
      });
    }
  }
}
