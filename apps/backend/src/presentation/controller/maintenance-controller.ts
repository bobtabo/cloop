/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';

import { AdminService, type AdminServiceDeps } from '../../application/admin/admin-service';
import { MaintenanceAddDto } from '../../application/maintenance/dto/maintenance-add-dto';
import { MaintenanceListDto } from '../../application/maintenance/dto/maintenance-list-dto';
import { MaintenanceTargetDto } from '../../application/maintenance/dto/maintenance-target-dto';
import { MaintenanceAdd } from '../../application/maintenance/maintenance-add';
import { MaintenanceCancel } from '../../application/maintenance/maintenance-cancel';
import { MaintenanceFinish } from '../../application/maintenance/maintenance-finish';
import { MaintenanceList } from '../../application/maintenance/maintenance-list';
import { MaintenanceService, type MaintenanceServiceDeps } from '../../application/maintenance/maintenance-service';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import { assign } from '../../support/mappers/assign';
import type { AppEnv, BodyOf } from '../http/env';
import { requireAdminSession } from '../middleware/admin-authenticate';
import { MaintenanceResponse } from '../response/maintenance-response';

/** メンテナンス管理の Controller の依存。 */
export type MaintenanceControllerDeps = Omit<AdminServiceDeps, 'logger'> &
  Omit<MaintenanceServiceDeps, 'logger'> & {
    transactions: TransactionRunner;
  };

/**
 * 管理サイトのメンテナンス管理の Controller クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MaintenanceController {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存
   */
  constructor(private readonly deps: MaintenanceControllerDeps) {}

  /**
   * リクエストのロガーを使う Service を作ります。
   *
   * @param c - Hono のコンテキスト
   * @returns 管理サイトのアカウントの Service と、メンテナンスの Service
   */
  private services(c: Context<AppEnv>): [AdminService, MaintenanceService] {
    const logger = c.get('logger');
    return [new AdminService({ ...this.deps, logger }), new MaintenanceService({ ...this.deps, logger })];
  }

  /**
   * 1 つのメンテナンスを扱う入力の DTO を作ります。
   *
   * @param c - Hono のコンテキスト
   * @returns 入力の DTO
   */
  private target(c: Context<AppEnv>): MaintenanceTargetDto {
    return assign(new MaintenanceTargetDto(), { ...c.get('input').path, accountId: requireAdminSession(c).adminId });
  }

  /**
   * メンテナンスの一覧（予約と履歴）を返します。
   *
   * @param c - Hono のコンテキスト
   * @returns 一覧の応答
   */
  async list(c: Context<AppEnv>) {
    const dto = assign(new MaintenanceListDto(), {
      ...c.get('input').query,
      accountId: requireAdminSession(c).adminId,
    });
    return c.json(MaintenanceResponse.list(await new MaintenanceList(...this.services(c)).execute(dto)));
  }

  /**
   * メンテナンスを開始・予約します。
   *
   * @param c - Hono のコンテキスト
   * @returns 開始・予約したメンテナンスの応答
   */
  async store(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'storeMaintenance'>;
    const dto = assign(new MaintenanceAddDto(), { ...body, accountId: requireAdminSession(c).adminId });
    const vo = await new MaintenanceAdd(...this.services(c), this.deps.transactions).execute(dto);
    return c.json(MaintenanceResponse.maintenance(vo));
  }

  /**
   * メンテナンスを解除します。
   *
   * @param c - Hono のコンテキスト
   * @returns 解除したメンテナンスの応答
   */
  async finish(c: Context<AppEnv>) {
    const vo = await new MaintenanceFinish(...this.services(c), this.deps.transactions).execute(this.target(c));
    return c.json(MaintenanceResponse.maintenance(vo));
  }

  /**
   * メンテナンスの予約を取り消します。
   *
   * @param c - Hono のコンテキスト
   * @returns 取り消したメンテナンスの応答
   */
  async cancel(c: Context<AppEnv>) {
    const vo = await new MaintenanceCancel(...this.services(c), this.deps.transactions).execute(this.target(c));
    return c.json(MaintenanceResponse.maintenance(vo));
  }
}
