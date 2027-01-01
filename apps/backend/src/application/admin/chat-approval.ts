/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Staff } from '../../domain/admin/entity/staff';
import type { ChatNotifier } from '../../domain/notification/gateway/chat-notifier';
import type { ApprovalReply } from '../../domain/notification/valueobject/approval-reply';
import { ConflictError } from '../../errors/conflict-error';
import { NotFoundError } from '../../errors/not-found-error';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { AdminService } from './admin-service';
import type { ChatApprovalDto } from './dto/chat-approval-dto';

/**
 * チャット（Slack）からの利用承認の UseCase クラスです（ワーカー）。
 * ボタンを押した人が、利用中の Administrator のときだけ承認・拒否します。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ChatApproval {
  /**
   * コンストラクタです。
   *
   * @param service - 管理サイトのアカウントの Service
   * @param transactions - トランザクションの実行
   * @param notifier - 通知のチャット
   */
  constructor(
    private readonly service: AdminService,
    private readonly transactions: TransactionRunner,
    private readonly notifier: ChatNotifier,
  ) {}

  /**
   * 利用申請を承認・拒否し、結果をチャットに返信します。
   *
   * @param dto - 入力の DTO
   * @throws ExternalServiceError チャットに問い合わせ・返信できないとき（再配信で再試行する）
   */
  async execute(dto: ChatApprovalDto): Promise<void> {
    const email = await this.notifier.findUserEmail(dto.chatUserId);
    const approver = email === null ? null : await this.service.findAdministratorByEmail(email);
    if (approver === null) {
      this.service.logger.warn('chat_approval_rejected', { account_id: dto.accountId, reason: 'insufficient_role' });
      await this.notifier.reply(dto.responseUrl, { kind: 'insufficient_role' });
      return;
    }
    await this.notifier.reply(dto.responseUrl, await this.decide(dto, approver));
  }

  /**
   * 承認・拒否し、返信の内容を返します。
   *
   * @param dto - 入力の DTO
   * @param approver - 承認者
   * @returns 返信の内容
   */
  private async decide(dto: ChatApprovalDto, approver: Staff): Promise<ApprovalReply> {
    // ボタンを押したあとに再申請を許可していれば、前の申請への操作（再配信）なので、新しい申請には使わない
    if (
      dto.pressedAt !== null &&
      (await this.service.reapplyAllowedAfter(dto.accountId, new Date(dto.pressedAt * 1000)))
    ) {
      return this.alreadyDecided(dto, approver);
    }
    try {
      const account = await this.transactions.run(() =>
        this.service.decide(dto.accountId, dto.result, approver, 'slack'),
      );
      return {
        kind: 'decided',
        result: dto.result,
        accountName: account.displayName,
        approverName: approver.displayName,
        decidedAt: account.updatedAt,
      };
    } catch (error) {
      if (error instanceof ConflictError && error.code === 'already_decided') return this.alreadyDecided(dto, approver);
      if (error instanceof NotFoundError) return { kind: 'not_found' };
      throw error;
    }
  }

  /**
   * すでに決まった申請への返信を返します。
   * 同じ人が Slack で同じ結果に決めた記録なら、決めたあとに返信できなかった再配信とみなし、結果の返信をもう一度作ります。
   *
   * @param dto - 入力の DTO
   * @param approver - 承認者
   * @returns 返信の内容
   */
  private async alreadyDecided(dto: ChatApprovalDto, approver: Staff): Promise<ApprovalReply> {
    const [last, account] = await Promise.all([
      this.service.findLastApproval(dto.accountId),
      this.service.findById(dto.accountId),
    ]);
    const retried =
      last?.channel === 'slack' && last.operatorStaffId === approver.requiredId && last.operation === dto.result;
    if (!retried || account === null) return { kind: 'already_decided' };
    return {
      kind: 'decided',
      result: dto.result,
      accountName: account.displayName,
      approverName: approver.displayName,
      decidedAt: last.operatedAt,
    };
  }
}
