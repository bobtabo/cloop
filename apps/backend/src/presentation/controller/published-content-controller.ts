/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';

import { AnnouncementService, type AnnouncementServiceDeps } from '../../application/announcement/announcement-service';
import { ContentImageService, type ContentImageServiceDeps } from '../../application/image/content-image-service';
import { PublishedAnnouncementListDto } from '../../application/announcement/dto/published-announcement-list-dto';
import { PublishedAnnouncementTargetDto } from '../../application/announcement/dto/published-announcement-target-dto';
import { PublishedAnnouncementDetail } from '../../application/announcement/published-announcement-detail';
import { PublishedAnnouncementList } from '../../application/announcement/published-announcement-list';
import { PublishedPolicyTargetDto } from '../../application/policy/dto/published-policy-target-dto';
import { PolicyService, type PolicyServiceDeps } from '../../application/policy/policy-service';
import { PublishedPolicyDetail } from '../../application/policy/published-policy-detail';
import { assign } from '../../support/mappers/assign';
import type { AppEnv } from '../http/env';
import { AnnouncementResponse } from '../response/announcement-response';
import { PolicyResponse } from '../response/policy-response';

/** 公開中のコンテンツの Controller の依存。 */
export type PublishedContentControllerDeps = Omit<AnnouncementServiceDeps, 'logger'> &
  Omit<PolicyServiceDeps, 'logger'> &
  ContentImageServiceDeps;

/** 公開中のコンテンツを、途中のキャッシュ（CDN・端末）に持たせる秒数（公開期間の変わり目の遅れの上限）。 */
const CACHE_SECONDS = 60;

/**
 * 公開中のお知らせ・利用規約・プライバシーポリシー（ログインしていなくても見られる）の Controller クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PublishedContentController {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存
   */
  constructor(private readonly deps: PublishedContentControllerDeps) {}

  /**
   * 応答を返します（誰が見ても同じ内容のため、途中のキャッシュに持たせる）。
   *
   * @param c - Hono のコンテキスト
   * @param body - 応答の本文
   * @returns 応答
   */
  private cached(c: Context<AppEnv>, body: object) {
    c.header('Cache-Control', `public, max-age=${CACHE_SECONDS}`);
    return c.json(body);
  }

  /**
   * 公開中のお知らせの一覧を返します。
   *
   * @param c - Hono のコンテキスト
   * @returns 一覧の応答
   */
  async announcements(c: Context<AppEnv>) {
    const service = new AnnouncementService({ ...this.deps, logger: c.get('logger') });
    const dto = assign(new PublishedAnnouncementListDto(), c.get('input').query);
    return this.cached(
      c,
      AnnouncementResponse.publishedList(await new PublishedAnnouncementList(service).execute(dto)),
    );
  }

  /**
   * 公開中のお知らせを返します。
   *
   * @param c - Hono のコンテキスト
   * @returns お知らせの応答
   */
  async announcement(c: Context<AppEnv>) {
    const service = new AnnouncementService({ ...this.deps, logger: c.get('logger') });
    const dto = assign(new PublishedAnnouncementTargetDto(), c.get('input').path);
    return this.cached(
      c,
      AnnouncementResponse.published(
        await new PublishedAnnouncementDetail(service, new ContentImageService(this.deps)).execute(dto),
      ),
    );
  }

  /**
   * 適用中の利用規約・プライバシーポリシーを返します。
   *
   * @param c - Hono のコンテキスト
   * @returns 利用規約・プライバシーポリシーの応答
   */
  async policy(c: Context<AppEnv>) {
    const service = new PolicyService({ ...this.deps, logger: c.get('logger') });
    const dto = assign(new PublishedPolicyTargetDto(), c.get('input').path);
    return this.cached(
      c,
      PolicyResponse.published(
        await new PublishedPolicyDetail(service, new ContentImageService(this.deps)).execute(dto),
      ),
    );
  }
}
