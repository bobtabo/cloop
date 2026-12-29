/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AdminLoginVo } from '../../domain/admin/valueobject/admin-login-vo';
import { AdminMeVo } from '../../domain/admin/valueobject/admin-me-vo';
import { AccountNotActiveError } from '../../errors/account-not-active-error';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { AdminService } from './admin-service';
import type { AdminLoginDto } from './dto/admin-login-dto';

/**
 * ログインする管理者を特定する UseCase クラスです。
 * Google で確かめたメールアドレスが、管理者として登録されているかを確かめます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminLogin {
  /**
   * コンストラクタです。
   *
   * @param service - 管理者の Service
   * @param transactions - トランザクションの実行
   */
  constructor(
    private readonly service: AdminService,
    private readonly transactions: TransactionRunner,
  ) {}

  /**
   * ログインする管理者を特定し、ログインを記録します。
   *
   * @param dto - 入力の DTO
   * @returns 管理者 ID と、ログインした管理者
   * @throws AccountNotActiveError メールアドレスが無い・管理者として登録されていないとき
   */
  async execute(dto: AdminLoginDto): Promise<AdminLoginVo> {
    const { email } = dto.identity;
    if (email === null) throw new AccountNotActiveError();
    return this.transactions.run(async () => {
      const admin = await this.service.findByEmail(email);
      if (admin === null) throw new AccountNotActiveError();
      admin.recordLogin(dto.identity, this.service.now());
      await this.service.save(admin);
      return new AdminLoginVo(admin.requiredId, new AdminMeVo(admin.displayName, admin.avatarUrl));
    });
  }
}
