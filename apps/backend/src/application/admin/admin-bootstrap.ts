/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ManagementAccount } from '../../domain/admin/entity/management-account';
import { ConflictError } from '../../errors/conflict-error';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { AdminService } from './admin-service';
import type { AdminBootstrapDto } from './dto/admin-bootstrap-dto';

/**
 * 最初の Administrator を登録する UseCase クラスです（DB に接続できる人が、コマンドで実行する）。
 * 利用中の Administrator がいないときだけ、1 回ログインしたアカウントを Administrator にします。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminBootstrap {
  /**
   * コンストラクタです。
   *
   * @param service - 管理サイトのアカウントの Service
   * @param transactions - トランザクションの実行
   */
  constructor(
    private readonly service: AdminService,
    private readonly transactions: TransactionRunner,
  ) {}

  /**
   * 最初の Administrator を登録します。
   *
   * @param dto - 入力の DTO
   * @returns Administrator にしたアカウント
   * @throws ConflictError 利用中の Administrator がすでにいるとき（administrator_exists）
   * @throws NotFoundError メールアドレスのアカウントが無い・1 つに決まらないとき
   */
  async execute(dto: AdminBootstrapDto): Promise<ManagementAccount> {
    return this.transactions.run(async () => {
      if (await this.service.hasAdministrator()) throw new ConflictError('already_decided', 'administrator_exists');
      const target = await this.service.lockByEmail(dto.email);
      const now = this.service.now();
      target.promoteToAdministrator(now);
      await this.service.save(target);
      await this.service.recordApproval(target, 'approved', null, 'bootstrap', now);
      return target;
    });
  }
}
