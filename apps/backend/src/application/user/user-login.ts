/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AccountAlreadyExistsError } from '../../domain/user/account-already-exists-error';
import { LoginVo } from '../../domain/user/valueobject/login-vo';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { UserLoginDto } from './dto/user-login-dto';
import type { UserService } from './user-service';

/**
 * ログインするユーザーを特定・登録する UseCase クラスです。
 * プロバイダーのアカウントでユーザーを探し、いなければ登録します。
 * 同じプロバイダーのアカウントで同時に初回ログインしたら、作られた方のユーザーでログインします。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserLogin {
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
   * ログインするユーザーを特定・登録します。
   *
   * @param dto - 入力の DTO
   * @returns ユーザー ID と、新規登録したか
   */
  async execute(dto: UserLoginDto): Promise<LoginVo> {
    const now = this.service.now();
    const existing = await this.service.findAccount(dto.identity);
    if (existing !== null) {
      await this.service.recordLogin(existing, dto.identity, now);
      return new LoginVo(existing.userId, false, (await this.service.findUser(existing.userId)).status);
    }
    try {
      const userId = await this.transactions.run(() => this.service.register(dto.identity, now));
      return new LoginVo(userId, true, 'active');
    } catch (error) {
      if (!(error instanceof AccountAlreadyExistsError)) throw error;
      const created = await this.service.findAccount(dto.identity);
      if (created === null) throw error;
      await this.service.recordLogin(created, dto.identity, now);
      return new LoginVo(created.userId, false, (await this.service.findUser(created.userId)).status);
    }
  }
}
