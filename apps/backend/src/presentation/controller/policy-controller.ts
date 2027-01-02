/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';

import { AdminService, type AdminServiceDeps } from '../../application/admin/admin-service';
import { ContentImageService, type ContentImageServiceDeps } from '../../application/image/content-image-service';
import { PolicyPublicationAddDto } from '../../application/policy/dto/policy-publication-add-dto';
import { PolicyVersionAddDto } from '../../application/policy/dto/policy-version-add-dto';
import { PolicyVersionEditDto } from '../../application/policy/dto/policy-version-edit-dto';
import { PolicyVersionListDto } from '../../application/policy/dto/policy-version-list-dto';
import { PolicyVersionTargetDto } from '../../application/policy/dto/policy-version-target-dto';
import { PolicyPublicationAdd } from '../../application/policy/policy-publication-add';
import { PolicyService, type PolicyServiceDeps } from '../../application/policy/policy-service';
import { PolicyVersionAdd } from '../../application/policy/policy-version-add';
import { PolicyVersionDetail } from '../../application/policy/policy-version-detail';
import { PolicyVersionEdit } from '../../application/policy/policy-version-edit';
import { PolicyVersionList } from '../../application/policy/policy-version-list';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import { assign } from '../../support/mappers/assign';
import type { AppEnv } from '../http/env';
import { requireAdminSession } from '../middleware/admin-authenticate';
import { PolicyResponse } from '../response/policy-response';

/** 利用規約・プライバシーポリシーの管理の Controller の依存。 */
export type PolicyControllerDeps = Omit<AdminServiceDeps, 'logger'> &
  Omit<PolicyServiceDeps, 'logger'> &
  ContentImageServiceDeps & {
    transactions: TransactionRunner;
  };

/**
 * 管理サイトの利用規約・プライバシーポリシーの管理の Controller クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PolicyController {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存
   */
  constructor(private readonly deps: PolicyControllerDeps) {}

  /**
   * リクエストのロガーを使う Service を作ります。
   *
   * @param c - Hono のコンテキスト
   * @returns 管理サイトのアカウントの Service と、利用規約・プライバシーポリシーの Service
   */
  private services(c: Context<AppEnv>): [AdminService, PolicyService] {
    const logger = c.get('logger');
    return [new AdminService({ ...this.deps, logger }), new PolicyService({ ...this.deps, logger })];
  }

  /**
   * 本文の画像の Service を作ります。
   *
   * @returns 本文の画像の Service
   */
  private images(): ContentImageService {
    return new ContentImageService(this.deps);
  }

  /**
   * パス・本文とログイン中のアカウントを、入力の DTO に写します。
   *
   * @param c - Hono のコンテキスト
   * @param dto - 写し先の DTO
   * @returns 入力の DTO
   */
  private input<T extends PolicyVersionListDto>(c: Context<AppEnv>, dto: T): T {
    const input = c.get('input');
    return assign(dto, { ...(input.body ?? {}), ...input.path, accountId: requireAdminSession(c).adminId });
  }

  /**
   * 版の一覧を返します。
   *
   * @param c - Hono のコンテキスト
   * @returns 一覧の応答
   */
  async list(c: Context<AppEnv>) {
    const vos = await new PolicyVersionList(...this.services(c)).execute(this.input(c, new PolicyVersionListDto()));
    return c.json(PolicyResponse.versions(vos));
  }

  /**
   * 下書きを作ります。
   *
   * @param c - Hono のコンテキスト
   * @returns 作った下書きの応答
   */
  async store(c: Context<AppEnv>) {
    const dto = this.input(c, new PolicyVersionAddDto());
    const vo = await new PolicyVersionAdd(...this.services(c), this.images(), this.deps.transactions).execute(dto);
    return c.json(PolicyResponse.version(vo));
  }

  /**
   * 版の詳細を返します。
   *
   * @param c - Hono のコンテキスト
   * @returns 版の応答
   */
  async detail(c: Context<AppEnv>) {
    const vo = await new PolicyVersionDetail(...this.services(c), this.images()).execute(
      this.input(c, new PolicyVersionTargetDto()),
    );
    return c.json(PolicyResponse.version(vo));
  }

  /**
   * 下書きを更新します。
   *
   * @param c - Hono のコンテキスト
   * @returns 更新した下書きの応答
   */
  async update(c: Context<AppEnv>) {
    const dto = this.input(c, new PolicyVersionEditDto());
    const vo = await new PolicyVersionEdit(...this.services(c), this.images(), this.deps.transactions).execute(dto);
    return c.json(PolicyResponse.version(vo));
  }

  /**
   * 下書きを公開します。
   *
   * @param c - Hono のコンテキスト
   * @returns 公開した版の応答
   */
  async publish(c: Context<AppEnv>) {
    const dto = this.input(c, new PolicyPublicationAddDto());
    const vo = await new PolicyPublicationAdd(...this.services(c), this.images(), this.deps.transactions).execute(dto);
    return c.json(PolicyResponse.version(vo));
  }
}
