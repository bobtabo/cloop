/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';

import { AdminService, type AdminServiceDeps } from '../../application/admin/admin-service';
import { StaffApproveDto } from '../../application/admin/dto/staff-approve-dto';
import { StaffDeleteDto } from '../../application/admin/dto/staff-delete-dto';
import { StaffListDto } from '../../application/admin/dto/staff-list-dto';
import { StaffOperationListDto } from '../../application/admin/dto/staff-operation-list-dto';
import { StaffReapplicationAllowDto } from '../../application/admin/dto/staff-reapplication-allow-dto';
import { StaffUpdateDto } from '../../application/admin/dto/staff-update-dto';
import { StaffApprove } from '../../application/admin/staff-approve';
import { StaffDelete } from '../../application/admin/staff-delete';
import { StaffList } from '../../application/admin/staff-list';
import { StaffOperationList } from '../../application/admin/staff-operation-list';
import { StaffReapplicationAllow } from '../../application/admin/staff-reapplication-allow';
import { StaffUpdate } from '../../application/admin/staff-update';
import type { JobQueue } from '../../domain/job/gateway/job-queue';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import { assign } from '../../support/mappers/assign';
import type { AppEnv, BodyOf } from '../http/env';
import { requireAdminSession } from '../middleware/admin-authenticate';
import { StaffResponse } from '../response/staff-response';

/** Controller の依存。 */
export type StaffControllerDeps = Omit<AdminServiceDeps, 'logger'> & {
  transactions: TransactionRunner;
  /** 管理サイトで決めた利用申請を、チャットの通知に反映するジョブのキュー。 */
  jobQueue: Pick<JobQueue, 'sendApprovalMessageUpdate'>;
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
    const account = await new StaffApprove(this.service(c), this.deps.transactions, this.deps.jobQueue).execute(dto);
    return c.json(StaffResponse.account(account));
  }

  /**
   * アカウントの権限を変えます。
   *
   * @param c - Hono のコンテキスト
   * @returns 変えたあとのアカウントの応答
   */
  async update(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'updateStaff'>;
    const dto = assign(new StaffUpdateDto(), {
      ...body,
      ...c.get('input').path,
      accountId: requireAdminSession(c).adminId,
    });
    const account = await new StaffUpdate(this.service(c), this.deps.transactions).execute(dto);
    return c.json(StaffResponse.account(account));
  }

  /**
   * アカウントを削除します（論理削除）。
   *
   * @param c - Hono のコンテキスト
   * @returns 成功の応答
   */
  async delete(c: Context<AppEnv>) {
    const dto = assign(new StaffDeleteDto(), {
      ...c.get('input').path,
      accountId: requireAdminSession(c).adminId,
    });
    await new StaffDelete(this.service(c), this.deps.transactions, this.deps.jobQueue).execute(dto);
    return c.json({ message: 'SUCCESS' });
  }

  /**
   * 拒否したアカウントに、再申請を許可します。
   *
   * @param c - Hono のコンテキスト
   * @returns 許可したあとのアカウントの応答
   */
  async allowReapplication(c: Context<AppEnv>) {
    const dto = assign(new StaffReapplicationAllowDto(), {
      ...c.get('input').path,
      accountId: requireAdminSession(c).adminId,
    });
    const account = await new StaffReapplicationAllow(this.service(c), this.deps.transactions).execute(dto);
    return c.json(StaffResponse.account(account));
  }

  /**
   * アカウントへの操作の履歴（承認履歴）を返します。
   *
   * @param c - Hono のコンテキスト
   * @returns 操作の履歴の応答
   */
  async operations(c: Context<AppEnv>) {
    const dto = assign(new StaffOperationListDto(), {
      ...c.get('input').query,
      accountId: requireAdminSession(c).adminId,
    });
    return c.json(StaffResponse.operations(await new StaffOperationList(this.service(c)).execute(dto)));
  }
}
