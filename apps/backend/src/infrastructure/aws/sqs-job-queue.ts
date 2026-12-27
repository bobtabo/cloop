/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ChangeMessageVisibilityCommand, SendMessageCommand, type SQSClient } from '@aws-sdk/client-sqs';

import type { AccountCleanupQueue } from '../../domain/account/gateway/account-cleanup-queue';
import type { JobQueue } from '../../domain/job/gateway/job-queue';
import type { AccountCleanupMessage } from '../../domain/account';
import { ExternalServiceError } from '../../domain/error';
import type { JobMessage } from '../../domain/job';

/**
 * SQS のジョブのキュークラスです（#13）。退会の後片付け（#30）も同じキューに送ります。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class SqsJobQueue implements JobQueue, AccountCleanupQueue {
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
   * {@inheritDoc AccountCleanupQueue.sendAccountCleanup}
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
  private async sendMessage(message: JobMessage | AccountCleanupMessage): Promise<void> {
    try {
      await this.sqs.send(new SendMessageCommand({ QueueUrl: this.queueUrl, MessageBody: JSON.stringify(message) }));
    } catch (error) {
      throw new ExternalServiceError('sqs', { cause: error });
    }
  }

  /**
   * 再試行までの間隔（受け取ったメッセージが、次に受け取れるようになるまでの時間）を決めます。
   *
   * @param receiptHandle - 受け取ったメッセージの受信ハンドル
   * @param seconds - 間隔（秒）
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
