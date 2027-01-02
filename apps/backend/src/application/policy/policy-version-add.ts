/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { PolicyVersionVo } from '../../domain/policy/valueobject/policy-version-vo';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { AdminService } from '../admin/admin-service';
import type { ContentImageService } from '../image/content-image-service';
import type { PolicyVersionAddDto } from './dto/policy-version-add-dto';
import type { PolicyService } from './policy-service';

/**
 * 利用規約・プライバシーポリシーの下書きを作る UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PolicyVersionAdd {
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
   * 新しい版を下書きで作ります（版の番号は、最後の版の次）。
   *
   * @param dto - 入力の DTO
   * @returns 作った下書き
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Operator 以上でないとき
   * @throws ValidationError 本文に使えない要素があるとき
   * @throws BusinessRuleError 本文の画像が無い・受け付けられないとき（image_not_found）
   * @throws ConflictError 下書きがすでにあるとき（invalid_status）
   */
  async execute(dto: PolicyVersionAddDto): Promise<PolicyVersionVo> {
    const operator = await this.admin.requireRole(dto.accountId, 'operator');
    const checked = this.service.contentOf(dto);
    const content = { ...checked, body: await this.images.store(checked.body) };
    const created = await this.transactions.run(() => this.service.createDraft(dto.kind, content, operator.requiredId));
    this.service.logger.info('policy_version_created', {
      kind: created.kind,
      number: created.number,
      operator_id: operator.requiredId,
    });
    const [vo] = await this.service.toVos(await this.service.versions(dto.kind), [created]);
    return new PolicyVersionVo({ ...vo!, body: await this.images.forAdmin(vo!.body) });
  }
}
