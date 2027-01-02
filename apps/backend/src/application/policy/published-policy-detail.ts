/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { PublishedPolicyVo } from '../../domain/policy/valueobject/published-policy-vo';
import type { PublishedPolicyTargetDto } from './dto/published-policy-target-dto';
import type { ContentImageService } from '../image/content-image-service';
import type { PolicyService } from './policy-service';

/**
 * 適用中の利用規約・プライバシーポリシー（スマホアプリの利用者向け）の UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PublishedPolicyDetail {
  /**
   * コンストラクタです。
   *
   * @param service - 利用規約・プライバシーポリシーの Service
   * @param images - 本文の画像の Service
   */
  constructor(
    private readonly service: PolicyService,
    private readonly images: ContentImageService,
  ) {}

  /**
   * 今日（日本時間）に適用中の版の内容を返します（適用開始日より前の版は返さない）。
   *
   * @param dto - 入力の DTO
   * @returns 適用中の版
   * @throws NotFoundError 適用中の版が無いとき
   */
  async execute(dto: PublishedPolicyTargetDto): Promise<PublishedPolicyVo> {
    const vo = await this.service.findPublished(dto.kind);
    return new PublishedPolicyVo({ ...vo, body: await this.images.forPublic(vo.body) });
  }
}
