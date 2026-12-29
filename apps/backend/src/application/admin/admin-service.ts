/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AdminCondition } from '../../domain/admin/condition/admin-condition';
import type { Admin } from '../../domain/admin/entity/admin';
import type { AdminRepository } from '../../domain/admin/repository/admin-repository';
import { UnauthenticatedError } from '../../errors/unauthenticated-error';

export type AdminServiceDeps = {
  admins: AdminRepository;
  now: () => Date;
};

/**
 * 管理者の Service クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminService {
  /**
   * コンストラクタです。
   *
   * @param deps - 管理者のリポジトリ・現在の日時
   */
  constructor(private readonly deps: AdminServiceDeps) {}

  /**
   * 現在の日時を返します。
   *
   * @returns 現在の日時
   */
  now(): Date {
    return this.deps.now();
  }

  /**
   * メールアドレスで管理者を探します。
   *
   * @param email - メールアドレス
   * @returns 管理者のエンティティ。
   * 登録されていなければ null
   */
  async findByEmail(email: string): Promise<Admin | null> {
    const [admin] = await this.deps.admins.findByCondition(new AdminCondition({ email }));
    return admin ?? null;
  }

  /**
   * ログイン中の管理者を取得します。
   *
   * @param adminId - 管理者 ID
   * @returns 管理者のエンティティ
   * @throws UnauthenticatedError 管理者が削除されていたとき
   */
  async findAdmin(adminId: number): Promise<Admin> {
    const admin = await this.deps.admins.findById(new AdminCondition({ id: adminId }));
    if (admin === null) throw new UnauthenticatedError('admin_not_found');
    return admin;
  }

  /**
   * 管理者を更新します。
   *
   * @param admin - 更新する管理者
   */
  async save(admin: Admin): Promise<void> {
    await this.deps.admins.update(admin);
  }
}
