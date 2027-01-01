/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';

import { AdminService, type AdminServiceDeps } from '../../application/admin/admin-service';
import { DebugStaffRegister } from '../../application/admin/debug-staff-register';
import { DebugStaffRegisterDto } from '../../application/admin/dto/debug-staff-register-dto';
import type { JobQueue } from '../../domain/job/gateway/job-queue';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import { assign } from '../../support/mappers/assign';
import type { AppEnv } from '../http/env';
import { requireAdminSession } from '../middleware/admin-authenticate';
import { StaffResponse } from '../response/staff-response';

/** デバッグのメニューの Controller が使う部品。 */
export type DebugControllerDeps = Omit<AdminServiceDeps, 'logger'> & {
  transactions: TransactionRunner;
  jobQueue: Pick<JobQueue, 'sendApprovalRequest'>;
  /** ダミーのアカウントを見分ける文字列を作る関数 */
  createId: () => string;
};

/**
 * 管理サイトのデバッグのメニューの Controller クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class DebugController {
  /**
   * コンストラクタです。
   *
   * @param deps - 使う部品
   */
  constructor(private readonly deps: DebugControllerDeps) {}

  /**
   * ダミーのアカウントで利用申請します。
   *
   * @param c - リクエストのコンテキスト
   * @returns 登録したアカウントの応答
   */
  async storeStaff(c: Context<AppEnv>) {
    const dto = assign(new DebugStaffRegisterDto(), {
      accountId: requireAdminSession(c).adminId,
      // 同じ形のメールアドレスが一覧で見分けやすいよう、末尾の 8 文字だけを使う
      key: this.deps.createId().replaceAll('-', '').slice(-8),
      requestId: c.get('requestId'),
    });
    const service = new AdminService({ ...this.deps, logger: c.get('logger') });
    const account = await new DebugStaffRegister(service, this.deps.transactions, this.deps.jobQueue).execute(dto);
    c.get('logger').info('debug_staff_registered', { account_id: account.requiredId });
    return c.json(StaffResponse.account(account));
  }
}
