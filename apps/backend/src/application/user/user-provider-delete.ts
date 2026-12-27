/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ConflictError } from '../../support/errors/conflict-error';
import { NotFoundError } from '../../support/errors/not-found-error';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { UserProviderDeleteDto } from './dto/user-provider-delete-dto';
import type { UserService } from './user-service';

/**
 * 認証プロバイダーを解除する UseCase クラスです。
 *
 * ログイン中のプロバイダーも解除できます（ログイン状態は続きます。再認証は求めません）。
 * ユーザーの行をロックしてから件数を確かめます（2 つを同時に解除して 0 件にしないためです）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserProviderDelete {
  /**
   * コンストラクタです。
   *
   * @param service - ユーザーの Service
   * @param transactions - トランザクションの実行
   */
  constructor(
    private readonly service: UserService,
    private readonly transactions: TransactionRunner,
  ) {}

  /**
   * 認証プロバイダーを解除します。
   *
   * @param dto - 入力の DTO
   * @throws ConflictError 最後の 1 つのとき（last_provider）
   * @throws NotFoundError 連携していないとき
   */
  async execute(dto: UserProviderDeleteDto): Promise<void> {
    await this.transactions.run(async () => {
      await this.service.lockUser(dto.userId);
      const links = await this.service.findUserProviders(dto.userId);
      const target = links.find((link) => link.provider === dto.provider);
      if (target === undefined) throw new NotFoundError();
      if (links.length <= 1) throw new ConflictError('last_provider');
      await this.service.unlink(target);
    });
    this.service.logger.info('provider_unlinked', { user_id: dto.userId, provider: dto.provider });
  }
}
