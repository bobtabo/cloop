/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { PolicyVersionVo } from '../../domain/policy/valueobject/policy-version-vo';
import { ConflictError } from '../../errors/conflict-error';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { AdminService } from '../admin/admin-service';
import type { ContentImageService } from '../image/content-image-service';
import type { PolicyPublicationAddDto } from './dto/policy-publication-add-dto';
import type { PolicyService } from './policy-service';

/**
 * 利用規約・プライバシーポリシーの下書きを公開する UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PolicyPublicationAdd {
  /**
   * コンストラクタです。
   *
   * @param admin - 管理サイトのアカウントの Service（権限の確認）
   * @param service - 利用規約・プライバシーポリシーの Service
   * @param images - 本文の画像の Service
   * @param transactions - トランザクションの実行
   */
  constructor(
    private readonly admin: AdminService,
    private readonly service: PolicyService,
    private readonly images: ContentImageService,
    private readonly transactions: TransactionRunner,
  ) {}

  /**
   * 下書きの版を、適用開始日を決めて公開します。
   * 適用開始日（日本時間）になると、その版が適用中になり、前の版は過去の版になります。
   *
   * @param dto - 入力の DTO
   * @returns 公開した版
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Administrator でないとき
   * @throws NotFoundError 版が無いとき
   * @throws ValidationError 適用開始日が今日より前・公開済みの版より前のとき（out_of_range）
   * @throws ConflictError 下書きでないとき（invalid_status）・ほかの人が先に更新したとき（version_conflict）
   */
  async execute(dto: PolicyPublicationAddDto): Promise<PolicyVersionVo> {
    const operator = await this.admin.requireRole(dto.accountId, 'administrator');
    const versions = await this.transactions.run(async () => {
      const locked = await this.service.versions(dto.kind, true);
      const target = this.service.pick(locked, dto.number);
      if (!target.isDraft) throw new ConflictError('invalid_status');
      this.service.checkEffectiveOn(locked, dto.effectiveOn);
      target.publish(dto.effectiveOn, operator.requiredId, dto.version, this.service.now());
      await this.service.save(target, dto.version);
      return locked;
    });
    this.service.logger.info('policy_version_published', {
      kind: dto.kind,
      number: dto.number,
      effective_on: dto.effectiveOn,
      operator_id: operator.requiredId,
    });
    const [vo] = await this.service.toVos(versions, [this.service.pick(versions, dto.number)]);
    return new PolicyVersionVo({ ...vo!, body: await this.images.forAdmin(vo!.body) });
  }
}
