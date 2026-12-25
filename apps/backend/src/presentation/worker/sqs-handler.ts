import type { SQSBatchResponse, SQSEvent, SQSRecord } from 'aws-lambda';

import type { ProcessJob } from '../../application/job/worker';
import type { Logger } from '../../application/port/logger';
import { isJobType, type JobMessage } from '../../domain/job';
import type { SqsJobQueue } from '../../infrastructure/aws/sqs-job-queue';
import { runWithLogContext, serializeError } from '../../infrastructure/logging/logger';

/** メッセージの本文を読む。読めなければ null（再試行しても変わらないため、捨てる）。 */
export function parseJobMessage(body: string): JobMessage | null {
  try {
    const value = JSON.parse(body) as Partial<JobMessage>;
    if (
      typeof value.jobId === 'string' &&
      Number.isSafeInteger(value.userId) &&
      isJobType(value.type) &&
      (value.requestId === undefined || typeof value.requestId === 'string')
    ) {
      return value as JobMessage;
    }
  } catch {
    // 下で null を返す
  }
  return null;
}

/**
 * SQS のイベントを処理する（#13）。失敗したメッセージだけを返し（ReportBatchItemFailures）、SQS に再配信させる。
 * 再試行の間隔は、メッセージが次に受け取れるようになるまでの時間を変えて決める。
 */
export function createSqsHandler(deps: { processJob: ProcessJob; queue: Pick<SqsJobQueue, 'delay'>; logger: Logger }) {
  const handleRecord = async (record: SQSRecord): Promise<boolean> => {
    const message = parseJobMessage(record.body);
    if (!message) {
      deps.logger.error('job_message_invalid', { message_id: record.messageId });
      return true;
    }
    return runWithLogContext(
      { requestId: message.requestId, userId: message.userId, jobId: message.jobId },
      async () => {
        const receiveCount = Number(record.attributes.ApproximateReceiveCount);
        try {
          const outcome = await deps.processJob(message, receiveCount);
          if (outcome.action === 'done') return true;
          await deps.queue.delay(record.receiptHandle, outcome.delaySeconds).catch((error: unknown) => {
            // 間隔を変えられなくても、可視性タイムアウトの後に再配信される
            deps.logger.warn('job_retry_delay_failed', { error: serializeError(error) });
          });
          return false;
        } catch (error) {
          // ジョブの状態を読めないなど（Valkey が使えない）。再配信で再試行する
          deps.logger.error('job_processing_error', { receive_count: receiveCount, error: serializeError(error) });
          return false;
        }
      },
    );
  };

  return async (event: SQSEvent): Promise<SQSBatchResponse> => {
    const batchItemFailures: SQSBatchResponse['batchItemFailures'] = [];
    for (const record of event.Records) {
      if (!(await handleRecord(record))) {
        batchItemFailures.push({ itemIdentifier: record.messageId });
      }
    }
    return { batchItemFailures };
  };
}
