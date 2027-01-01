/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';

import { AdminService, type AdminServiceDeps } from '../../application/admin/admin-service';
import { AdminUserDetail } from '../../application/admin-user/admin-user-detail';
import { AdminUserList } from '../../application/admin-user/admin-user-list';
import { AdminUserService, type AdminUserServiceDeps } from '../../application/admin-user/admin-user-service';
import { AdminUserSessionDelete } from '../../application/admin-user/admin-user-session-delete';
import { AdminUserSuspend } from '../../application/admin-user/admin-user-suspend';
import { AdminUserUnsuspend } from '../../application/admin-user/admin-user-unsuspend';
import { AdminUserListDto } from '../../application/admin-user/dto/admin-user-list-dto';
import { AdminUserSuspendDto } from '../../application/admin-user/dto/admin-user-suspend-dto';
import { AdminUserTargetDto } from '../../application/admin-user/dto/admin-user-target-dto';
import { UserOperationListDto } from '../../application/admin-user/dto/user-operation-list-dto';
import { UserOperationList } from '../../application/admin-user/user-operation-list';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import { assign } from '../../support/mappers/assign';
import type { AppEnv, BodyOf } from '../http/env';
import { requireAdminSession } from '../middleware/admin-authenticate';
import { AdminUserResponse } from '../response/admin-user-response';

/** 管理サイトのユーザー管理の Controller の依存。 */
export type AdminUserControllerDeps = Omit<AdminServiceDeps, 'logger'> &
  Omit<AdminUserServiceDeps, 'logger' | 'now'> & {
    transactions: TransactionRunner;
  };

/**
 * 管理サイトのユーザー管理（スマホアプリの利用者）の Controller クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminUserController {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存
   */
  constructor(private readonly deps: AdminUserControllerDeps) {}

  /**
   * リクエストのロガーを使う Service を作ります。
   *
   * @param c - Hono のコンテキスト
   * @returns 管理サイトのアカウントの Service と、ユーザー管理の Service
   */
  private services(c: Context<AppEnv>): [AdminService, AdminUserService] {
    const logger = c.get('logger');
    return [new AdminService({ ...this.deps, logger }), new AdminUserService({ ...this.deps, logger })];
  }

  /**
   * 1 人の利用者を扱う入力の DTO を作ります。
   *
   * @param c - Hono のコンテキスト
   * @returns 入力の DTO
   */
  private target(c: Context<AppEnv>): AdminUserTargetDto {
    return assign(new AdminUserTargetDto(), { ...c.get('input').path, accountId: requireAdminSession(c).adminId });
  }

  /**
   * 利用者の一覧を返します。
   *
   * @param c - Hono のコンテキスト
   * @returns 一覧の応答
   */
  async list(c: Context<AppEnv>) {
    const dto = assign(new AdminUserListDto(), { ...c.get('input').query, accountId: requireAdminSession(c).adminId });
    return c.json(AdminUserResponse.list(await new AdminUserList(...this.services(c)).execute(dto)));
  }

  /**
   * 利用者の詳細を返します。
   *
   * @param c - Hono のコンテキスト
   * @returns 詳細の応答
   */
  async detail(c: Context<AppEnv>) {
    return c.json(AdminUserResponse.user(await new AdminUserDetail(...this.services(c)).execute(this.target(c))));
  }

  /**
   * 利用者を利用停止にします。
   *
   * @param c - Hono のコンテキスト
   * @returns 利用停止にしたあとの詳細の応答
   */
  async suspend(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'storeUserSuspension'>;
    const dto = assign(new AdminUserSuspendDto(), { ...body, ...this.target(c) });
    const vo = await new AdminUserSuspend(...this.services(c), this.deps.transactions).execute(dto);
    return c.json(AdminUserResponse.user(vo));
  }

  /**
   * 利用者の利用停止を解除します。
   *
   * @param c - Hono のコンテキスト
   * @returns 解除したあとの詳細の応答
   */
  async unsuspend(c: Context<AppEnv>) {
    const vo = await new AdminUserUnsuspend(...this.services(c), this.deps.transactions).execute(this.target(c));
    return c.json(AdminUserResponse.user(vo));
  }

  /**
   * 利用者を強制ログアウトします。
   *
   * @param c - Hono のコンテキスト
   * @returns 成功の応答
   */
  async deleteSessions(c: Context<AppEnv>) {
    await new AdminUserSessionDelete(...this.services(c), this.deps.transactions).execute(this.target(c));
    return c.json({ message: 'SUCCESS' });
  }

  /**
   * 利用者への操作の履歴を返します。
   *
   * @param c - Hono のコンテキスト
   * @returns 操作の履歴の応答
   */
  async operations(c: Context<AppEnv>) {
    const dto = assign(new UserOperationListDto(), {
      ...c.get('input').query,
      ...c.get('input').path,
      accountId: requireAdminSession(c).adminId,
    });
    return c.json(AdminUserResponse.operations(await new UserOperationList(...this.services(c)).execute(dto)));
  }
}
