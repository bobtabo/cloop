/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { AdminBootstrap } from '../../../src/application/admin/admin-bootstrap';
import { AdminService } from '../../../src/application/admin/admin-service';
import { ApprovalMessageUpdate } from '../../../src/application/admin/approval-message-update';
import { ApprovalRequestNotify } from '../../../src/application/admin/approval-request-notify';
import { ChatApproval } from '../../../src/application/admin/chat-approval';
import { AdminBootstrapDto } from '../../../src/application/admin/dto/admin-bootstrap-dto';
import { ApprovalMessageUpdateDto } from '../../../src/application/admin/dto/approval-message-update-dto';
import { ApprovalRequestNotifyDto } from '../../../src/application/admin/dto/approval-request-notify-dto';
import { ChatApprovalDto } from '../../../src/application/admin/dto/chat-approval-dto';
import { ConflictError } from '../../../src/errors/conflict-error';
import { ExternalServiceError } from '../../../src/errors/external-service-error';
import { NotFoundError } from '../../../src/errors/not-found-error';
import { assign } from '../../../src/support/mappers/assign';
import { MemoryChatNotifier, MemoryStaffOperationRepository, MemoryStaffRepository } from '../../helpers/admin-fakes';
import { immediateTransactions } from '../../helpers/auth-fakes';
import { captureLogger } from '../../helpers/test-helpers';

const NOW = new Date('2026-06-01T00:00:00Z');
const RESPONSE_URL = 'https://hooks.slack.com/actions/1';

function setup() {
  const accounts = new MemoryStaffRepository();
  const operations = new MemoryStaffOperationRepository();
  const notifier = new MemoryChatNotifier();
  const service = new AdminService({ accounts, operations, now: () => NOW, logger: captureLogger().logger });
  return { accounts, operations, notifier, service };
}

const chatDto = (accountId: number, result: 'approved' | 'rejected' = 'approved', chatUserId = 'U1') =>
  assign(new ChatApprovalDto(), { accountId, result, chatUserId, responseUrl: RESPONSE_URL });

describe('ApprovalRequestNotify', () => {
  it('利用申請中のアカウントだけを通知する', async () => {
    const { accounts, notifier, service } = setup();
    const pending = accounts.add('new@example.test');
    const active = accounts.add('ope@example.test', 'operator', 'active');
    const usecase = new ApprovalRequestNotify(service, notifier, immediateTransactions);
    await usecase.execute(new ApprovalRequestNotifyDto(pending.requiredId));
    await usecase.execute(new ApprovalRequestNotifyDto(active.requiredId));
    await usecase.execute(new ApprovalRequestNotifyDto(99));
    expect(notifier.requests).toEqual([
      { accountId: pending.requiredId, name: null, email: 'new@example.test', requestedAt: pending.createdAt },
    ]);
    // 通知したメッセージを覚える
    expect(accounts.byId(pending.requiredId)!.approvalMessage).toEqual({ channel: 'C1', messageId: 'ts-1' });
  });

  it('チャットに送れなければ、再試行のために例外を投げる', async () => {
    const { accounts, notifier, service } = setup();
    accounts.add('new@example.test');
    notifier.failWith = new ExternalServiceError('slack');
    await expect(
      new ApprovalRequestNotify(service, notifier, immediateTransactions).execute(new ApprovalRequestNotifyDto(1)),
    ).rejects.toBe(notifier.failWith);
  });
});

describe('ApprovalMessageUpdate', () => {
  it('管理サイトで承認・拒否・削除した利用申請の通知を、決まった内容に書き換える', async () => {
    const { accounts, operations, notifier, service } = setup();
    const boss = accounts.add('boss@example.test', 'administrator', 'active');
    const approved = accounts.add('a@example.test');
    const deleted = accounts.add('d@example.test');
    const silent = accounts.add('s@example.test');
    const notify = new ApprovalRequestNotify(service, notifier, immediateTransactions);
    for (const account of [approved, deleted]) await notify.execute(new ApprovalRequestNotifyDto(account.requiredId));
    await service.decide(approved.requiredId, 'approved', boss, 'admin_site');
    const target = accounts.byId(deleted.requiredId)!;
    target.delete(NOW);
    await accounts.update(target);
    await service.recordOperation(target, 'deleted', boss, 'admin_site', NOW);
    const usecase = new ApprovalMessageUpdate(service, notifier);
    for (const account of [approved, deleted, silent]) {
      await usecase.execute(new ApprovalMessageUpdateDto(account.requiredId));
    }
    expect(notifier.updates).toEqual([
      {
        message: { channel: 'C1', messageId: 'ts-1' },
        state: {
          kind: 'decided',
          result: 'approved',
          accountName: 'a@example.test',
          approverName: 'boss@example.test',
          decidedAt: NOW,
        },
      },
      {
        message: { channel: 'C1', messageId: 'ts-2' },
        state: { kind: 'deleted', accountName: 'd@example.test', operatorName: 'boss@example.test', deletedAt: NOW },
      },
    ]);
    expect(operations.rows).toHaveLength(2);
  });

  it('利用申請中のまま・通知していないアカウントは、書き換えない', async () => {
    const { accounts, notifier, service } = setup();
    const pending = accounts.add('new@example.test');
    await new ApprovalRequestNotify(service, notifier, immediateTransactions).execute(
      new ApprovalRequestNotifyDto(pending.requiredId),
    );
    await new ApprovalMessageUpdate(service, notifier).execute(new ApprovalMessageUpdateDto(pending.requiredId));
    await new ApprovalMessageUpdate(service, notifier).execute(new ApprovalMessageUpdateDto(99));
    expect(notifier.updates).toEqual([]);
  });
});

describe('ApprovalMessageUpdate（決まったあと）', () => {
  it('決まったあとに削除しても承認・拒否の結果で書き換え、再申請のあとは前の申請の結果を使わない', async () => {
    const { accounts, notifier, service } = setup();
    const boss = accounts.add('boss@example.test', 'administrator', 'active');
    const target = accounts.add('a@example.test');
    const notify = new ApprovalRequestNotify(service, notifier, immediateTransactions);
    await notify.execute(new ApprovalRequestNotifyDto(target.requiredId));
    await service.decide(target.requiredId, 'rejected', boss, 'admin_site');
    const account = accounts.byId(target.requiredId)!;
    account.allowReapply(NOW);
    await service.recordOperation(account, 'reapply_allowed', boss, 'admin_site', NOW);
    account.reapply(NOW);
    account.rememberApprovalMessage({ channel: 'C1', messageId: 'ts-new' });
    account.delete(NOW);
    await accounts.update(account);
    await service.recordOperation(account, 'deleted', boss, 'admin_site', NOW);
    expect(await service.approvalMessageState(account)).toMatchObject({ kind: 'deleted' });
    const decided = accounts.add('d@example.test');
    await service.decide(decided.requiredId, 'approved', boss, 'admin_site');
    const later = accounts.byId(decided.requiredId)!;
    later.delete(NOW);
    await service.recordOperation(later, 'deleted', boss, 'admin_site', NOW);
    expect(await service.approvalMessageState(later)).toMatchObject({ kind: 'decided', result: 'approved' });
  });

  it('再申請を許可しただけなら拒否の結果で書き換え、通知している間に許可したら前の通知を覚えない', async () => {
    const { accounts, notifier, service } = setup();
    const boss = accounts.add('boss@example.test', 'administrator', 'active');
    const target = accounts.add('a@example.test');
    const notify = new ApprovalRequestNotify(service, notifier, immediateTransactions);
    // 送っている間に拒否し、再申請を許可する
    notifier.whilePosting = async () => {
      await service.decide(target.requiredId, 'rejected', boss, 'admin_site');
      const account = accounts.byId(target.requiredId)!;
      account.allowReapply(NOW);
      await accounts.update(account);
      await service.recordOperation(account, 'reapply_allowed', boss, 'admin_site', NOW);
    };
    await notify.execute(new ApprovalRequestNotifyDto(target.requiredId));
    expect(accounts.byId(target.requiredId)!.approvalMessage).toBeNull();
    expect(notifier.updates).toEqual([]);
    const allowed = accounts.byId(target.requiredId)!;
    allowed.rememberApprovalMessage({ channel: 'C1', messageId: 'ts-1' });
    expect(await service.approvalMessageState(allowed)).toMatchObject({ kind: 'decided', result: 'rejected' });
  });

  it('通知したあとの書き換えに失敗して再配信されたら、書き換えだけをやり直す', async () => {
    const { accounts, notifier, service } = setup();
    const boss = accounts.add('boss@example.test', 'administrator', 'active');
    const target = accounts.add('a@example.test');
    const account = accounts.byId(target.requiredId)!;
    account.rememberApprovalMessage({ channel: 'C1', messageId: 'ts-1' });
    await service.decide(target.requiredId, 'approved', boss, 'admin_site');
    await new ApprovalRequestNotify(service, notifier, immediateTransactions).execute(
      new ApprovalRequestNotifyDto(target.requiredId),
    );
    expect(notifier.requests).toEqual([]);
    expect(notifier.updates).toEqual([
      expect.objectContaining({
        message: { channel: 'C1', messageId: 'ts-1' },
        state: expect.objectContaining({ result: 'approved' }),
      }),
    ]);
  });
});

describe('ChatApproval', () => {
  it('押した人の Slack のメールアドレスが利用中の Administrator なら、承認して記録し、結果を返信する', async () => {
    const { accounts, operations, notifier, service } = setup();
    accounts.add('boss@example.test', 'administrator', 'active');
    const pending = accounts.add('new@example.test');
    notifier.emails.set('U1', 'boss@example.test');
    await new ChatApproval(service, immediateTransactions, notifier).execute(chatDto(pending.requiredId));
    expect(accounts.byId(pending.requiredId)).toMatchObject({ role: 'operator', status: 'active' });
    expect(operations.rows).toEqual([
      expect.objectContaining({ operation: 'approved', operatorStaffId: 1, channel: 'slack', operatedAt: NOW }),
    ]);
    expect(notifier.replies).toEqual([
      {
        responseUrl: RESPONSE_URL,
        reply: {
          kind: 'decided',
          result: 'approved',
          accountName: 'new@example.test',
          approverName: 'boss@example.test',
          decidedAt: NOW,
        },
      },
    ]);
  });

  it('Administrator でない・利用中でない・メールアドレスが分からない人は、承認せずに知らせる', async () => {
    const { accounts, operations, notifier, service } = setup();
    accounts.add('ope@example.test', 'operator', 'active');
    accounts.add('boss@example.test', 'administrator', 'rejected');
    const pending = accounts.add('new@example.test');
    notifier.emails.set('U1', 'ope@example.test');
    notifier.emails.set('U2', 'boss@example.test');
    const usecase = new ChatApproval(service, immediateTransactions, notifier);
    for (const user of ['U1', 'U2', 'U3']) await usecase.execute(chatDto(pending.requiredId, 'approved', user));
    expect(accounts.byId(pending.requiredId)!.status).toBe('pending');
    expect(operations.rows).toEqual([]);
    expect(notifier.replies.map((entry) => entry.reply)).toEqual(Array(3).fill({ kind: 'insufficient_role' }));
  });

  it('決まった申請・無いアカウントは、そのことを知らせる', async () => {
    const { accounts, notifier, service } = setup();
    accounts.add('boss@example.test', 'administrator', 'active');
    const decided = accounts.add('ope@example.test', 'operator', 'active');
    notifier.emails.set('U1', 'boss@example.test');
    const usecase = new ChatApproval(service, immediateTransactions, notifier);
    await usecase.execute(chatDto(decided.requiredId, 'rejected'));
    await usecase.execute(chatDto(99));
    expect(notifier.replies.map((entry) => entry.reply)).toEqual([{ kind: 'already_decided' }, { kind: 'not_found' }]);
  });
});

describe('ChatApproval（再配信）', () => {
  it('決めたあとに返信できず再配信されたときは、記録を増やさずに結果の返信をもう一度送る', async () => {
    const { accounts, operations, notifier, service } = setup();
    accounts.add('boss@example.test', 'administrator', 'active');
    const pending = accounts.add('new@example.test');
    notifier.emails.set('U1', 'boss@example.test');
    notifier.emails.set('U2', 'boss@example.test');
    const usecase = new ChatApproval(service, immediateTransactions, notifier);
    await usecase.execute(chatDto(pending.requiredId));
    await usecase.execute(chatDto(pending.requiredId));
    await usecase.execute(chatDto(pending.requiredId, 'rejected'));
    expect(operations.rows).toHaveLength(1);
    expect(notifier.replies.map((entry) => entry.reply.kind)).toEqual(['decided', 'decided', 'already_decided']);
  });

  it('ボタンを押したあとに再申請を許可していれば、前の申請への再配信として、新しい申請を決めない', async () => {
    const { accounts, operations, notifier, service } = setup();
    const boss = accounts.add('boss@example.test', 'administrator', 'active');
    const pending = accounts.add('new@example.test');
    notifier.emails.set('U1', 'boss@example.test');
    const usecase = new ChatApproval(service, immediateTransactions, notifier);
    const pressedAt = NOW.getTime() / 1000 - 60;
    await usecase.execute(assign(chatDto(pending.requiredId, 'rejected'), { pressedAt }));
    const account = accounts.byId(pending.requiredId)!;
    account.allowReapply(NOW);
    await service.recordOperation(account, 'reapply_allowed', boss, 'admin_site', NOW);
    account.reapply(NOW);
    await usecase.execute(assign(chatDto(pending.requiredId, 'rejected'), { pressedAt }));
    expect(account.status).toBe('pending');
    expect(operations.rows.map((row) => row.operation)).toEqual(['rejected', 'reapply_allowed']);
    expect(notifier.replies.map((entry) => entry.reply.kind)).toEqual(['decided', 'decided']);
    await usecase.execute(assign(chatDto(pending.requiredId, 'approved'), { pressedAt: NOW.getTime() / 1000 + 60 }));
    expect(accounts.byId(pending.requiredId)!.status).toBe('active');
  });
});

describe('AdminBootstrap', () => {
  it('Administrator がいなければ、1 回ログインしたアカウントを Administrator・利用中にし、記録する', async () => {
    const { accounts, operations, service } = setup();
    accounts.add('boss@example.test');
    const account = await new AdminBootstrap(service, immediateTransactions).execute(
      new AdminBootstrapDto('boss@example.test'),
    );
    expect(account).toMatchObject({ role: 'administrator', status: 'active' });
    expect(accounts.byId(1)).toMatchObject({ role: 'administrator', status: 'active' });
    expect(operations.rows).toEqual([
      expect.objectContaining({ operation: 'approved', operatorStaffId: null, channel: 'bootstrap' }),
    ]);
  });

  it('利用中の Administrator がいる・アカウントが無ければ、登録しない', async () => {
    const { accounts, service } = setup();
    const usecase = new AdminBootstrap(service, immediateTransactions);
    await expect(usecase.execute(new AdminBootstrapDto('none@example.test'))).rejects.toBeInstanceOf(NotFoundError);
    accounts.add('boss@example.test', 'administrator', 'active');
    accounts.add('other@example.test');
    await expect(usecase.execute(new AdminBootstrapDto('other@example.test'))).rejects.toBeInstanceOf(ConflictError);
    expect(accounts.byId(2)!.role).toBe('guest');
  });
});
