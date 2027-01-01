/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { StaffOperationCondition } from '../../domain/admin/condition/staff-operation-condition';
import { StaffOperationListVo } from '../../domain/admin/valueobject/staff-operation-list-vo';
import { StaffOperationVo } from '../../domain/admin/valueobject/staff-operation-vo';
import type { AdminService } from './admin-service';
import type { StaffOperationListDto } from './dto/staff-operation-list-dto';

/**
 * アカウントへの操作の履歴（承認履歴）の一覧の UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StaffOperationList {
  /**
   * コンストラクタです。
   *
   * @param service - 管理サイトのアカウントの Service
   */
  constructor(private readonly service: AdminService) {}

  /**
   * 操作の記録の 1 ページを、操作された人・操作した人の名前つきで返します。
   *
   * @param dto - 入力の DTO
   * @returns 操作の履歴の 1 ページ
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Administrator でないとき
   */
  async execute(dto: StaffOperationListDto): Promise<StaffOperationListVo> {
    await this.service.requireRole(dto.accountId, 'administrator');
    const condition = new StaffOperationCondition({
      ...(dto.operation === null ? {} : { operation: dto.operation }),
      ...(dto.staffId === null ? {} : { staffId: dto.staffId }),
      limit: dto.limit,
      page: dto.page,
    });
    const { operations, total } = await this.service.listOperations(condition);
    const ids = new Set(
      operations.flatMap((row) => [row.staffId, ...(row.operatorStaffId === null ? [] : [row.operatorStaffId])]),
    );
    const accounts = new Map((await this.service.findByIds([...ids])).map((account) => [account.requiredId, account]));
    return new StaffOperationListVo({
      operations: operations.map((operation) => StaffOperationVo.of(operation, accounts)),
      total,
      page: dto.page,
      limit: dto.limit,
    });
  }
}
