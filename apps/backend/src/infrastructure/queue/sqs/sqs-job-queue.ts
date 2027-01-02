/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ChangeMessageVisibilityCommand, SendMessageCommand, type SQSClient } from '@aws-sdk/client-sqs';

import type { JobQueue } from '../../../domain/job/gateway/job-queue';
import { ExternalServiceError } from '../../../errors/external-service-error';
import type {
  AccountCleanupMessage,
  ApprovalInteractionMessage,
  ApprovalMessageUpdateMessage,
  ApprovalRequestMessage,
  JobMessage,
} from '../../../domain/job';

/**
 * SQS のジョブのキュークラスです（#13）。
 * 退会の後片付け（#30）も同じキューに送ります。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class SqsJobQueue implements JobQueue {
  /**
   * コンストラクタです。
   *
   * @param sqs - SQS のクライアント
   * @param queueUrl - キューの URL
   */
  constructor(
    private readonly sqs: SQSClient,
    private readonly queueUrl: string,
  ) {}

  /**
   * {@inheritDoc JobQueue.send}
   */
  send(message: JobMessage): Promise<void> {
    return this.sendMessage(message);
  }

  /**
   * {@inheritDoc JobQueue.sendApprovalRequest}
   */
  sendApprovalRequest(message: ApprovalRequestMessage): Promise<void> {
    return this.sendMessage(message);
  }

  /**
   * {@inheritDoc JobQueue.sendApprovalInteraction}
   */
  sendApprovalInteraction(message: ApprovalInteractionMessage): Promise<void> {
    return this.sendMessage(message);
  }

  /**
   * {@inheritDoc JobQueue.sendApprovalMessageUpdate}
   */
  sendApprovalMessageUpdate(message: ApprovalMessageUpdateMessage): Promise<void> {
    return this.sendMessage(message);
  }

  /**
   * {@inheritDoc JobQueue.sendAccountCleanup}
   */
  sendAccountCleanup(message: AccountCleanupMessage): Promise<void> {
    return this.sendMessage(message);
  }

  /**
   * メッセージを JSON にしてキューに送ります。
   *
   * @param message - ジョブ・退会の後片付けのメッセージ
   * @throws ExternalServiceError 送れなかったとき
   */
  private async sendMessage(
    message:
      | JobMessage
      | AccountCleanupMessage
      | ApprovalRequestMessage
      | ApprovalInteractionMessage
      | ApprovalMessageUpdateMessage,
  ): Promise<void> {
    try {
      await this.sqs.send(new SendMessageCommand({ QueueUrl: this.queueUrl, MessageBody: JSON.stringify(message) }));
    } catch (error) {
      throw new ExternalServiceError('sqs', { cause: error });
    }
  }

  /**
   * {@inheritDoc JobQueue.delay}
   */
  async delay(receiptHandle: string, seconds: number): Promise<void> {
    try {
      await this.sqs.send(
        new ChangeMessageVisibilityCommand({
          QueueUrl: this.queueUrl,
          ReceiptHandle: receiptHandle,
          VisibilityTimeout: seconds,
        }),
      );
    } catch (error) {
      throw new ExternalServiceError('sqs', { cause: error });
    }
  }
}
