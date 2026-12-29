/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ManagementAccountStatus, ManagementRole } from '@cloop/shared';

import type { ManagementAccountApprovalCondition } from '../../src/domain/admin/condition/management-account-approval-condition';
import type { ManagementAccountCondition } from '../../src/domain/admin/condition/management-account-condition';
import { ManagementAccount } from '../../src/domain/admin/entity/management-account';
import { ManagementAccountApproval } from '../../src/domain/admin/entity/management-account-approval';
import type { AdminAuthVerifier } from '../../src/domain/admin/gateway/admin-auth-verifier';
import type { ManagementAccountApprovalRepository } from '../../src/domain/admin/repository/management-account-approval-repository';
import type { ManagementAccountRepository } from '../../src/domain/admin/repository/management-account-repository';
import type { ChatNotifier } from '../../src/domain/notification/gateway/chat-notifier';
import type { ChatRequestVerifier } from '../../src/domain/notification/gateway/chat-request-verifier';
import type { ApprovalReply } from '../../src/domain/notification/valueobject/approval-reply';
import type { ApprovalRequestVo } from '../../src/domain/notification/valueobject/approval-request-vo';
import { BusinessRuleError } from '../../src/errors/business-rule-error';
import { ConflictError } from '../../src/errors/conflict-error';
import { MemoryJobQueue } from './fakes';

// 管理サイトのアカウント・利用承認の偽物（テスト用）

export class MemoryManagementAccountRepository implements ManagementAccountRepository {
  readonly rows: ManagementAccount[] = [];

  add(email: string, role: ManagementRole = 'guest', status: ManagementAccountStatus = 'pending'): ManagementAccount {
    const now = new Date(Date.UTC(2026, 0, 1, 0, this.rows.length));
    const account = new ManagementAccount({
      id: this.rows.length + 1,
      googleUserId: `google-${email}`,
      email,
      name: null,
      avatarUrl: null,
      role,
      status,
      lastLoginAt: null,
      createdAt: now,
      updatedAt: now,
    });
    this.rows.push(account);
    return account;
  }

  private matches(condition: ManagementAccountCondition): ManagementAccount[] {
    const keys = ['id', 'googleUserId', 'email', 'role', 'status'] as const;
    return this.rows
      .filter((row) => keys.every((key) => condition[key] === null || row[key] === condition[key]))
      .map((row) => new ManagementAccount({ ...row }));
  }

  findById(condition: ManagementAccountCondition): Promise<ManagementAccount | null> {
    return Promise.resolve(this.matches(condition)[0] ?? null);
  }

  lockById(condition: ManagementAccountCondition): Promise<ManagementAccount | null> {
    return this.findById(condition);
  }

  findByCondition(condition: ManagementAccountCondition): Promise<ManagementAccount[]> {
    const rows = this.matches(condition).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime() || (b.id ?? 0) - (a.id ?? 0),
    );
    if (condition.limit === null) return Promise.resolve(rows);
    const start = ((condition.page ?? 1) - 1) * condition.limit;
    return Promise.resolve(rows.slice(start, start + condition.limit));
  }

  countByCondition(condition: ManagementAccountCondition): Promise<number> {
    return Promise.resolve(this.matches(condition).length);
  }

  create(account: ManagementAccount): Promise<ManagementAccount> {
    if (this.rows.some((row) => row.googleUserId === account.googleUserId)) {
      return Promise.reject(new ConflictError('duplicated_request'));
    }
    const created = new ManagementAccount({ ...account, id: this.rows.length + 1 });
    this.rows.push(created);
    return Promise.resolve(new ManagementAccount({ ...created }));
  }

  update(account: ManagementAccount): Promise<void> {
    const index = this.rows.findIndex((row) => row.id === account.id);
    if (index >= 0) this.rows[index] = new ManagementAccount({ ...account });
    return Promise.resolve();
  }

  remove(id: number): void {
    const index = this.rows.findIndex((row) => row.id === id);
    if (index >= 0) this.rows.splice(index, 1);
  }

  byId(id: number): ManagementAccount | undefined {
    return this.rows.find((row) => row.id === id);
  }
}

export class MemoryManagementAccountApprovalRepository implements ManagementAccountApprovalRepository {
  readonly rows: ManagementAccountApproval[] = [];

  findByCondition(condition: ManagementAccountApprovalCondition): Promise<ManagementAccountApproval[]> {
    return Promise.resolve(
      this.rows.filter(
        (row) => condition.managementAccountId === null || row.managementAccountId === condition.managementAccountId,
      ),
    );
  }

  create(approval: ManagementAccountApproval): Promise<ManagementAccountApproval> {
    const created = new ManagementAccountApproval({ ...approval, id: this.rows.length + 1 });
    this.rows.push(created);
    return Promise.resolve(created);
  }
}

// 認可コード `code-{メールアドレス}` を、そのメールアドレスの Google のアカウント（sub は `google-{メールアドレス}`）として受け付ける
// `code-unverified` はメールアドレスを確かめていないアカウント、それ以外は検証の失敗（invalid_authorization）
export const fakeAdminAuthVerifier: AdminAuthVerifier = {
  verify: (authorization) => {
    const match = /^code-(.+)$/.exec(authorization.code);
    if (!match) return Promise.reject(new BusinessRuleError('invalid_authorization'));
    const email = match[1] === 'unverified' ? null : match[1]!;
    return Promise.resolve({
      googleUserId: `google-${match[1]!}`,
      email,
      name: '管理 太郎',
      avatarUrl: 'https://avatar.example.test/admin.png',
    });
  },
};

// 署名のヘッダーが `valid` のリクエストだけを、Slack からのリクエストとして受け付ける
export const fakeChatVerifier: ChatRequestVerifier = {
  verify: (request) => request.signature === 'valid',
};

export class MemoryChatNotifier implements ChatNotifier {
  readonly requests: ApprovalRequestVo[] = [];
  readonly replies: { responseUrl: string; reply: ApprovalReply }[] = [];
  /** チャットの利用者 ID とメールアドレスの対応。 */
  readonly emails = new Map<string, string>();
  failWith: Error | null = null;

  postApprovalRequest(request: ApprovalRequestVo): Promise<void> {
    if (this.failWith) return Promise.reject(this.failWith);
    this.requests.push(request);
    return Promise.resolve();
  }

  findUserEmail(chatUserId: string): Promise<string | null> {
    return Promise.resolve(this.emails.get(chatUserId) ?? null);
  }

  reply(responseUrl: string, reply: ApprovalReply): Promise<void> {
    this.replies.push({ responseUrl, reply });
    return Promise.resolve();
  }
}

export function fakeAdminDeps() {
  return {
    verifier: fakeAdminAuthVerifier,
    accounts: new MemoryManagementAccountRepository(),
    approvals: new MemoryManagementAccountApprovalRepository(),
    chatVerifier: fakeChatVerifier,
    jobQueue: new MemoryJobQueue(),
  };
}
