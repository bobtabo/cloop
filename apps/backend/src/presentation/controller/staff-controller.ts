/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';

import { AdminService, type AdminServiceDeps } from '../../application/admin/admin-service';
import { StaffApproveDto } from '../../application/admin/dto/staff-approve-dto';
import { StaffListDto } from '../../application/admin/dto/staff-list-dto';
import { StaffApprove } from '../../application/admin/staff-approve';
import { StaffList } from '../../application/admin/staff-list';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import { assign } from '../../support/mappers/assign';
import type { AppEnv, BodyOf } from '../http/env';
import { requireAdminSession } from '../middleware/admin-authenticate';
import { StaffResponse } from '../response/staff-response';

/** Controller の依存。 */
export type StaffControllerDeps = Omit<AdminServiceDeps, 'logger'> & {
  transactions: TransactionRunner;
};

/**
 * 管理サイトのアカウント（一覧・利用承認）の Controller クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StaffController {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存
   */
  constructor(private readonly deps: StaffControllerDeps) {}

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
    const dto = assign(new StaffListDto(), {
      ...c.get('input').query,
      accountId: requireAdminSession(c).adminId,
    });
    return c.json(StaffResponse.list(await new StaffList(this.service(c)).execute(dto)));
  }

  /**
   * 利用申請を承認・拒否します。
   *
   * @param c - Hono のコンテキスト
   * @returns 承認・拒否したあとのアカウントの応答
   */
  async approve(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'storeStaffApproval'>;
    const dto = assign(new StaffApproveDto(), {
      ...body,
      ...c.get('input').path,
      accountId: requireAdminSession(c).adminId,
    });
    const account = await new StaffApprove(this.service(c), this.deps.transactions).execute(dto);
    return c.json(StaffResponse.account(account));
  }
}
