/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { PolicyVersionVo } from '../../domain/policy/valueobject/policy-version-vo';
import type { AdminService } from '../admin/admin-service';
import type { ContentImageService } from '../image/content-image-service';
import type { PolicyVersionTargetDto } from './dto/policy-version-target-dto';
import type { PolicyService } from './policy-service';

/**
 * 利用規約・プライバシーポリシーの版の詳細の UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PolicyVersionDetail {
  /**
   * コンストラクタです。
   *
   * @param admin - 管理サイトのアカウントの Service（権限の確認）
   * @param service - 利用規約・プライバシーポリシーの Service
   * @param images - 本文の画像の Service
   */
  constructor(
    private readonly admin: AdminService,
    private readonly service: PolicyService,
    private readonly images: ContentImageService,
  ) {}

  /**
   * 版の内容を返します。
   *
   * @param dto - 入力の DTO
   * @returns 版
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Operator 以上でないとき
   * @throws NotFoundError 版が無いとき
   */
  async execute(dto: PolicyVersionTargetDto): Promise<PolicyVersionVo> {
    await this.admin.requireRole(dto.accountId, 'operator');
    const versions = await this.service.versions(dto.kind);
    const [vo] = await this.service.toVos(versions, [this.service.pick(versions, dto.number)]);
    return new PolicyVersionVo({ ...vo!, body: await this.images.forAdmin(vo!.body) });
  }
}
