/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Staff } from '../../domain/admin/entity/staff';
import type { AdminIdentity } from '../../domain/admin/valueobject/admin-identity';
import type { JobQueue } from '../../domain/job/gateway/job-queue';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import { AdminLogin } from './admin-login';
import type { AdminService } from './admin-service';
import { AdminLoginDto } from './dto/admin-login-dto';
import type { DebugStaffRegisterDto } from './dto/debug-staff-register-dto';

/**
 * デバッグのメニューから、ダミーのアカウントで利用申請する UseCase クラスです。
 * Google の認証結果をダミーにして、ログインと同じ処理で Guest（利用申請中）として登録し、利用申請を通知します。
 * Slack の利用承認を、Google アカウントを用意せずに試すためのもので、ローカル・テストだけで使います。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class DebugStaffRegister {
  /**
   * コンストラクタです。
   *
   * @param service - 管理サイトのアカウントの Service
   * @param transactions - トランザクション
   * @param jobQueue - 利用申請の通知のキュー
   */
  constructor(
    private readonly service: AdminService,
    private readonly transactions: TransactionRunner,
    private readonly jobQueue: Pick<JobQueue, 'sendApprovalRequest'>,
  ) {}

  /**
   * ダミーのアカウントを登録し、利用申請を通知します。
   *
   * @param dto - 入力
   * @returns 登録したアカウント
   * @throws InsufficientRoleError 操作したアカウントが Administrator でないとき
   */
  async execute(dto: DebugStaffRegisterDto): Promise<Staff> {
    await this.service.requireRole(dto.accountId, 'administrator');
    const identity: AdminIdentity = {
      googleUserId: `debug-${dto.key}`,
      email: `debug-${dto.key}@example.com`,
      name: `デバッグ ${dto.key}`,
      avatarUrl: null,
    };
    const login = await new AdminLogin(this.service, this.transactions, this.jobQueue).execute(
      new AdminLoginDto(identity, dto.requestId),
    );
    return login.account;
  }
}
