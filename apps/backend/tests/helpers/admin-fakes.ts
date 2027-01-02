/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { StaffStatus, StaffRole } from '@cloop/shared';

import type { StaffCondition } from '../../src/domain/admin/condition/staff-condition';
import type { StaffOperationCondition } from '../../src/domain/admin/condition/staff-operation-condition';
import { Staff } from '../../src/domain/admin/entity/staff';
import { StaffOperation } from '../../src/domain/admin/entity/staff-operation';
import type { AdminAuthVerifier } from '../../src/domain/admin/gateway/admin-auth-verifier';
import type { StaffOperationRepository } from '../../src/domain/admin/repository/staff-operation-repository';
import type { StaffRepository } from '../../src/domain/admin/repository/staff-repository';
import type { UserOperationCondition } from '../../src/domain/user/condition/user-operation-condition';
import { UserOperation } from '../../src/domain/user/entity/user-operation';
import type { UserOperationRepository } from '../../src/domain/user/repository/user-operation-repository';
import type { ChatNotifier } from '../../src/domain/notification/gateway/chat-notifier';
import type { ChatRequestVerifier } from '../../src/domain/notification/gateway/chat-request-verifier';
import type { ApprovalMessageState } from '../../src/domain/notification/valueobject/approval-message-state';
import type { ApprovalReply } from '../../src/domain/notification/valueobject/approval-reply';
import type { ApprovalRequestVo } from '../../src/domain/notification/valueobject/approval-request-vo';
import type { ChatMessageRef } from '../../src/domain/notification/valueobject/chat-message-ref';
import { BusinessRuleError } from '../../src/errors/business-rule-error';
import { ConflictError } from '../../src/errors/conflict-error';
import { MemoryJobQueue } from './fakes';

// 管理サイトのアカウント・利用承認の偽物（テスト用）

export class MemoryStaffRepository implements StaffRepository {
  readonly rows: Staff[] = [];

  add(email: string, role: StaffRole = 'guest', status: StaffStatus = 'pending'): Staff {
    const now = new Date(Date.UTC(2026, 0, 1, 0, this.rows.length));
    const account = new Staff({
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
      reapplyAllowed: false,
      deletedAt: null,
      approvalMessageChannel: null,
      approvalMessageId: null,
    });
    this.rows.push(account);
    return account;
  }

  private matches(condition: StaffCondition): Staff[] {
    const keys = ['id', 'googleUserId', 'email', 'role', 'status', 'reapplyAllowed', 'deletedAt'] as const;
    return this.rows
      .filter((row) => keys.every((key) => condition[key] === null || row[key] === condition[key]))
      .filter((row) => condition.ids === null || condition.ids.includes(row.requiredId))
      .filter((row) => !condition.excludeDeleted || row.deletedAt === null)
      .map((row) => new Staff({ ...row }));
  }

  findById(condition: StaffCondition): Promise<Staff | null> {
    return Promise.resolve(this.matches(condition)[0] ?? null);
  }

  lockById(condition: StaffCondition): Promise<Staff | null> {
    return this.findById(condition);
  }

  findByCondition(condition: StaffCondition): Promise<Staff[]> {
    const rows = this.matches(condition).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime() || (b.id ?? 0) - (a.id ?? 0),
    );
    if (condition.limit === null) return Promise.resolve(rows);
    const start = ((condition.page ?? 1) - 1) * condition.limit;
    return Promise.resolve(rows.slice(start, start + condition.limit));
  }

  countByCondition(condition: StaffCondition): Promise<number> {
    return Promise.resolve(this.matches(condition).length);
  }

  create(account: Staff): Promise<Staff> {
    if (this.rows.some((row) => row.googleUserId === account.googleUserId)) {
      return Promise.reject(new ConflictError('duplicated_request'));
    }
    const created = new Staff({ ...account, id: this.rows.length + 1 });
    this.rows.push(created);
    return Promise.resolve(new Staff({ ...created }));
  }

  update(account: Staff): Promise<void> {
    const index = this.rows.findIndex((row) => row.id === account.id);
    if (index >= 0) this.rows[index] = new Staff({ ...account });
    return Promise.resolve();
  }

  remove(id: number): void {
    const index = this.rows.findIndex((row) => row.id === id);
    if (index >= 0) this.rows.splice(index, 1);
  }

  byId(id: number): Staff | undefined {
    return this.rows.find((row) => row.id === id);
  }
}

export class MemoryStaffOperationRepository implements StaffOperationRepository {
  readonly rows: StaffOperation[] = [];

  private matches(condition: StaffOperationCondition): StaffOperation[] {
    const keys = ['staffId', 'operation'] as const;
    return this.rows
      .filter((row) => keys.every((key) => condition[key] === null || row[key] === condition[key]))
      .sort((a, b) => b.operatedAt.getTime() - a.operatedAt.getTime() || (b.id ?? 0) - (a.id ?? 0));
  }

  findByCondition(condition: StaffOperationCondition): Promise<StaffOperation[]> {
    const rows = this.matches(condition);
    if (condition.limit === null) return Promise.resolve(rows);
    const start = ((condition.page ?? 1) - 1) * condition.limit;
    return Promise.resolve(rows.slice(start, start + condition.limit));
  }

  countByCondition(condition: StaffOperationCondition): Promise<number> {
    return Promise.resolve(this.matches(condition).length);
  }

  create(operation: StaffOperation): Promise<StaffOperation> {
    const created = new StaffOperation({ ...operation, id: this.rows.length + 1 });
    this.rows.push(created);
    return Promise.resolve(created);
  }
}

export class MemoryUserOperationRepository implements UserOperationRepository {
  readonly rows: UserOperation[] = [];

  private matches(condition: UserOperationCondition): UserOperation[] {
    const keys = ['userId', 'operation'] as const;
    return this.rows
      .filter((row) => keys.every((key) => condition[key] === null || row[key] === condition[key]))
      .sort((a, b) => b.operatedAt.getTime() - a.operatedAt.getTime() || (b.id ?? 0) - (a.id ?? 0));
  }

  findByCondition(condition: UserOperationCondition): Promise<UserOperation[]> {
    const rows = this.matches(condition);
    if (condition.limit === null) return Promise.resolve(rows);
    const start = ((condition.page ?? 1) - 1) * condition.limit;
    return Promise.resolve(rows.slice(start, start + condition.limit));
  }

  countByCondition(condition: UserOperationCondition): Promise<number> {
    return Promise.resolve(this.matches(condition).length);
  }

  create(operation: UserOperation): Promise<UserOperation> {
    const created = new UserOperation({ ...operation, id: this.rows.length + 1 });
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
  readonly updates: { message: ChatMessageRef; state: ApprovalMessageState }[] = [];
  /** チャットの利用者 ID とメールアドレスの対応。 */
  readonly emails = new Map<string, string>();
  failWith: Error | null = null;

  // 送っている間に起きることを差し込む（競合のテスト）
  whilePosting: (() => Promise<void>) | null = null;

  async postApprovalRequest(request: ApprovalRequestVo): Promise<ChatMessageRef | null> {
    if (this.failWith) throw this.failWith;
    this.requests.push(request);
    const messageId = `ts-${this.requests.length}`;
    if (this.whilePosting) await this.whilePosting();
    return { channel: 'C1', messageId };
  }

  updateApprovalMessage(message: ChatMessageRef, state: ApprovalMessageState): Promise<void> {
    if (this.failWith) return Promise.reject(this.failWith);
    this.updates.push({ message, state });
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
    accounts: new MemoryStaffRepository(),
    operations: new MemoryStaffOperationRepository(),
    userOperations: new MemoryUserOperationRepository(),
    chatVerifier: fakeChatVerifier,
    jobQueue: new MemoryJobQueue(),
  };
}
