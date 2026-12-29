/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';

import { AdminService, type AdminServiceDeps } from '../../application/admin/admin-service';
import { ManagementAccountApproveDto } from '../../application/admin/dto/management-account-approve-dto';
import { ManagementAccountListDto } from '../../application/admin/dto/management-account-list-dto';
import { ManagementAccountApprove } from '../../application/admin/management-account-approve';
import { ManagementAccountList } from '../../application/admin/management-account-list';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import { assign } from '../../support/mappers/assign';
import type { AppEnv, BodyOf } from '../http/env';
import { requireAdminSession } from '../middleware/admin-authenticate';
import { ManagementAccountResponse } from '../response/management-account-response';

/** Controller の依存。 */
export type ManagementAccountControllerDeps = Omit<AdminServiceDeps, 'logger'> & {
  transactions: TransactionRunner;
};

/**
 * 管理サイトのアカウント（一覧・利用承認）の Controller クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ManagementAccountController {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存
   */
  constructor(private readonly deps: ManagementAccountControllerDeps) {}

  /**
   * リクエストのロガーを使う Service を作ります。
   *
   * @param c - Hono のコンテキスト
   * @returns 管理サイトのアカウントの Service
   */
  private service(c: Context<AppEnv>): AdminService {
    return new AdminService({ ...this.deps, logger: c.get('logger') });
  }

  /**
   * アカウントの一覧を返します。
   *
   * @param c - Hono のコンテキスト
   * @returns 一覧の応答
   */
  async list(c: Context<AppEnv>) {
    const dto = assign(new ManagementAccountListDto(), {
      ...c.get('input').query,
      accountId: requireAdminSession(c).adminId,
    });
    return c.json(ManagementAccountResponse.list(await new ManagementAccountList(this.service(c)).execute(dto)));
  }

  /**
   * 利用申請を承認・拒否します。
   *
   * @param c - Hono のコンテキスト
   * @returns 承認・拒否したあとのアカウントの応答
   */
  async approve(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'storeManagementAccountApproval'>;
    const dto = assign(new ManagementAccountApproveDto(), {
      ...body,
      ...c.get('input').path,
      accountId: requireAdminSession(c).adminId,
    });
    const account = await new ManagementAccountApprove(this.service(c), this.deps.transactions).execute(dto);
    return c.json(ManagementAccountResponse.account(account));
  }
}
