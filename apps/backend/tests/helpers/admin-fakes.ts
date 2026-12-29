/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AdminCondition } from '../../src/domain/admin/condition/admin-condition';
import { Admin } from '../../src/domain/admin/entity/admin';
import type { AdminAuthVerifier } from '../../src/domain/admin/gateway/admin-auth-verifier';
import type { AdminRepository } from '../../src/domain/admin/repository/admin-repository';
import { BusinessRuleError } from '../../src/errors/business-rule-error';

// 管理サイトの認証の偽物（テスト用）

export class MemoryAdminRepository implements AdminRepository {
  readonly rows: Admin[] = [];

  add(email: string): Admin {
    const now = new Date('2026-01-01T00:00:00Z');
    const admin = new Admin({
      id: this.rows.length + 1,
      email,
      name: null,
      avatarUrl: null,
      lastLoginAt: null,
      createdAt: now,
      updatedAt: now,
    });
    this.rows.push(admin);
    return admin;
  }

  private matches(condition: AdminCondition): Admin[] {
    return this.rows.filter(
      (row) =>
        (condition.id === null || row.id === condition.id) &&
        (condition.email === null || row.email === condition.email),
    );
  }

  findById(condition: AdminCondition): Promise<Admin | null> {
    return Promise.resolve(this.matches(condition)[0] ?? null);
  }

  findByCondition(condition: AdminCondition): Promise<Admin[]> {
    return Promise.resolve(this.matches(condition));
  }

  update(admin: Admin): Promise<void> {
    const index = this.rows.findIndex((row) => row.id === admin.id);
    if (index >= 0) this.rows[index] = new Admin({ ...admin });
    return Promise.resolve();
  }

  remove(id: number): void {
    const index = this.rows.findIndex((row) => row.id === id);
    if (index >= 0) this.rows.splice(index, 1);
  }
}

// 認可コード `code-{メールアドレス}` を、そのメールアドレスの Google のアカウントとして受け付ける
// `code-unverified` はメールアドレスを確かめていないアカウント、それ以外は検証の失敗（invalid_authorization）
export const fakeAdminAuthVerifier: AdminAuthVerifier = {
  verify: (authorization) => {
    const match = /^code-(.+)$/.exec(authorization.code);
    if (!match) return Promise.reject(new BusinessRuleError('invalid_authorization'));
    const email = match[1] === 'unverified' ? null : match[1]!;
    return Promise.resolve({ email, name: '管理 太郎', avatarUrl: 'https://avatar.example.test/admin.png' });
  },
};

export function fakeAdminDeps() {
  return { verifier: fakeAdminAuthVerifier, admins: new MemoryAdminRepository() };
}
