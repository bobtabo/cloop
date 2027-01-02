/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { PolicyVersionVo } from '../../domain/policy/valueobject/policy-version-vo';
import type { AdminService } from '../admin/admin-service';
import type { PolicyVersionListDto } from './dto/policy-version-list-dto';
import type { PolicyService } from './policy-service';

/**
 * 利用規約・プライバシーポリシーの版の一覧の UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PolicyVersionList {
  /**
   * コンストラクタです。
   *
   * @param admin - 管理サイトのアカウントの Service（権限の確認）
   * @param service - 利用規約・プライバシーポリシーの Service
   */
  constructor(
    private readonly admin: AdminService,
    private readonly service: PolicyService,
  ) {}

  /**
   * 種類の版を、新しい順に返します。
   *
   * @param dto - 入力の DTO
   * @returns 版の一覧
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Operator 以上でないとき
   */
  async execute(dto: PolicyVersionListDto): Promise<PolicyVersionVo[]> {
    await this.admin.requireRole(dto.accountId, 'operator');
    const versions = await this.service.versions(dto.kind);
    return this.service.toVos(versions, versions);
  }
}
