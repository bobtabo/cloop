import { ChangeMessageVisibilityCommand, SendMessageCommand, type SQSClient } from '@aws-sdk/client-sqs';

import type { AccountCleanupQueue } from '../../domain/account/gateway/account-cleanup-queue';
import type { JobQueue } from '../../domain/job/gateway/job-queue';
import type { AccountCleanupMessage } from '../../domain/account';
import { ExternalServiceError } from '../../domain/error';
import type { JobMessage } from '../../domain/job';

/** SQS のジョブのキュー（#13）。退会の後片付け（#30）も同じキューに送る。 */
export class SqsJobQueue implements JobQueue, AccountCleanupQueue {
  constructor(
    private readonly sqs: SQSClient,
    private readonly queueUrl: string,
  ) {}

  send(message: JobMessage): Promise<void> {
    return this.sendMessage(message);
  }

  sendAccountCleanup(message: AccountCleanupMessage): Promise<void> {
    return this.sendMessage(message);
  }

  private async sendMessage(message: JobMessage | AccountCleanupMessage): Promise<void> {
    try {
      await this.sqs.send(new SendMessageCommand({ QueueUrl: this.queueUrl, MessageBody: JSON.stringify(message) }));
    } catch (error) {
      throw new ExternalServiceError('sqs', { cause: error });
    }
  }

  /** 再試行までの間隔を決める（受け取ったメッセージが、次に受け取れるようになるまでの時間）。 */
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
