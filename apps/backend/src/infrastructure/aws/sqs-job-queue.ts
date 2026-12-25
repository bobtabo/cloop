import { ChangeMessageVisibilityCommand, SendMessageCommand, type SQSClient } from '@aws-sdk/client-sqs';

import type { JobQueue } from '../../application/port/job';
import { ExternalServiceError } from '../../domain/error';
import type { JobMessage } from '../../domain/job';

/** SQS のジョブのキュー（#13）。 */
export class SqsJobQueue implements JobQueue {
  constructor(
    private readonly sqs: SQSClient,
    private readonly queueUrl: string,
  ) {}

  async send(message: JobMessage): Promise<void> {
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
