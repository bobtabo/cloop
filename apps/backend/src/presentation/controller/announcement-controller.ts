/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';

import { AdminService, type AdminServiceDeps } from '../../application/admin/admin-service';
import { AnnouncementAdd } from '../../application/announcement/announcement-add';
import { AnnouncementDetail } from '../../application/announcement/announcement-detail';
import { AnnouncementEdit } from '../../application/announcement/announcement-edit';
import { AnnouncementList } from '../../application/announcement/announcement-list';
import { AnnouncementRevisionList } from '../../application/announcement/announcement-revision-list';
import { AnnouncementService, type AnnouncementServiceDeps } from '../../application/announcement/announcement-service';
import { ContentImageService, type ContentImageServiceDeps } from '../../application/image/content-image-service';
import { AnnouncementAddDto } from '../../application/announcement/dto/announcement-add-dto';
import { AnnouncementEditDto } from '../../application/announcement/dto/announcement-edit-dto';
import { AnnouncementListDto } from '../../application/announcement/dto/announcement-list-dto';
import { AnnouncementTargetDto } from '../../application/announcement/dto/announcement-target-dto';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import { assign } from '../../support/mappers/assign';
import type { AppEnv, BodyOf } from '../http/env';
import { requireAdminSession } from '../middleware/admin-authenticate';
import { AnnouncementResponse } from '../response/announcement-response';

/** お知らせの管理の Controller の依存。 */
export type AnnouncementControllerDeps = Omit<AdminServiceDeps, 'logger'> &
  Omit<AnnouncementServiceDeps, 'logger'> &
  ContentImageServiceDeps & {
    transactions: TransactionRunner;
  };

/**
 * 管理サイトのお知らせの管理の Controller クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AnnouncementController {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存
   */
  constructor(private readonly deps: AnnouncementControllerDeps) {}

  /**
   * リクエストのロガーを使う Service を作ります。
   *
   * @param c - Hono のコンテキスト
   * @returns 管理サイトのアカウントの Service と、お知らせの Service
   */
  private services(c: Context<AppEnv>): [AdminService, AnnouncementService] {
    const logger = c.get('logger');
    return [new AdminService({ ...this.deps, logger }), new AnnouncementService({ ...this.deps, logger })];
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
   * 1 つのお知らせを扱う入力の DTO を作ります。
   *
   * @param c - Hono のコンテキスト
   * @returns 入力の DTO
   */
  private target(c: Context<AppEnv>): AnnouncementTargetDto {
    return assign(new AnnouncementTargetDto(), { ...c.get('input').path, accountId: requireAdminSession(c).adminId });
  }

  /**
   * お知らせの一覧を返します。
   *
   * @param c - Hono のコンテキスト
   * @returns 一覧の応答
   */
  async list(c: Context<AppEnv>) {
    const dto = assign(new AnnouncementListDto(), {
      ...c.get('input').query,
      accountId: requireAdminSession(c).adminId,
    });
    return c.json(AnnouncementResponse.adminList(await new AnnouncementList(...this.services(c)).execute(dto)));
  }

  /**
   * お知らせを登録します。
   *
   * @param c - Hono のコンテキスト
   * @returns 登録したお知らせの応答
   */
  async store(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'storeAnnouncement'>;
    const dto = assign(new AnnouncementAddDto(), { ...body, accountId: requireAdminSession(c).adminId });
    const vo = await new AnnouncementAdd(...this.services(c), this.images(), this.deps.transactions).execute(dto);
    return c.json(AnnouncementResponse.admin(vo));
  }

  /**
   * お知らせの詳細を返します。
   *
   * @param c - Hono のコンテキスト
   * @returns お知らせの応答
   */
  async detail(c: Context<AppEnv>) {
    return c.json(
      AnnouncementResponse.admin(
        await new AnnouncementDetail(...this.services(c), this.images()).execute(this.target(c)),
      ),
    );
  }

  /**
   * お知らせを更新します。
   *
   * @param c - Hono のコンテキスト
   * @returns 更新したお知らせの応答
   */
  async update(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'updateAnnouncement'>;
    const dto = assign(new AnnouncementEditDto(), { ...body, ...this.target(c) });
    const vo = await new AnnouncementEdit(...this.services(c), this.images(), this.deps.transactions).execute(dto);
    return c.json(AnnouncementResponse.admin(vo));
  }

  /**
   * お知らせの改定履歴を返します。
   *
   * @param c - Hono のコンテキスト
   * @returns 改定履歴の応答
   */
  async revisions(c: Context<AppEnv>) {
    const vos = await new AnnouncementRevisionList(...this.services(c)).execute(this.target(c));
    return c.json(AnnouncementResponse.revisions(vos));
  }
}
