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
import type { PolicyVersionEditDto } from './dto/policy-version-edit-dto';
import type { PolicyService } from './policy-service';

/**
 * 利用規約・プライバシーポリシーの下書きを更新する UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PolicyVersionEdit {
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
   * 下書きの版の内容を更新します（公開した版は変えない）。
   *
   * @param dto - 入力の DTO
   * @returns 更新した下書き
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Operator 以上でないとき
   * @throws ValidationError 本文に使えない要素があるとき
   * @throws BusinessRuleError 本文の画像が無い・受け付けられないとき（image_not_found）
   * @throws NotFoundError 版が無いとき
   * @throws ConflictError 下書きでないとき（invalid_status）・ほかの人が先に更新したとき（version_conflict）
   */
  async execute(dto: PolicyVersionEditDto): Promise<PolicyVersionVo> {
    const operator = await this.admin.requireRole(dto.accountId, 'operator');
    const content = this.service.contentOf(dto);
    const versions = await this.images.storing(content.body, (body) =>
      this.transactions.run(async () => {
        const locked = await this.service.versions(dto.kind, true);
        const target = this.service.pick(locked, dto.number);
        if (!target.isDraft) throw new ConflictError('invalid_status');
        target.edit({ ...content, body }, operator.requiredId, dto.version, this.service.now());
        await this.service.save(target, dto.version);
        return locked;
      }),
    );
    this.service.logger.info('policy_version_updated', {
      kind: dto.kind,
      number: dto.number,
      operator_id: operator.requiredId,
    });
    const [vo] = await this.service.toVos(versions, [this.service.pick(versions, dto.number)]);
    return new PolicyVersionVo({ ...vo!, body: await this.images.forAdmin(vo!.body) });
  }
}
