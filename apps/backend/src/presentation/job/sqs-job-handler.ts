/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { SQSBatchResponse, SQSEvent, SQSRecord } from 'aws-lambda';

import type { AccountCleanup } from '../../application/job/account-cleanup';
import { AccountCleanupDto } from '../../application/job/dto/account-cleanup-dto';
import { JobRunDto } from '../../application/job/dto/job-run-dto';
import type { JobRun } from '../../application/job/job-run';
import type { Logger } from '../../support/logging/logger';
import { isJobType, type AccountCleanupMessage, type JobMessage } from '../../domain/job';
import type { JobQueue } from '../../domain/job/gateway/job-queue';
import { runWithLogContext } from '../../support/logging/log-context';
import { serializeError } from '../../support/logging/serialize-error';

/**
 * ジョブのメッセージの本文を読みます。
 *
 * @param body - メッセージの本文
 * @returns ジョブのメッセージ。
 * 読めなければ null（再試行しても変わらないため、捨てる）
 */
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
 * 退会の後片付けのメッセージを読みます。
 *
 * @param body - メッセージの本文
 * @returns 後片付けのメッセージ。
 * 後片付けのメッセージでなければ null
 */
export function parseAccountCleanupMessage(body: string): AccountCleanupMessage | null {
  try {
    const value = JSON.parse(body) as Partial<AccountCleanupMessage>;
    if (
      value.kind === 'account_cleanup' &&
      Number.isSafeInteger(value.userId) &&
      (value.userId ?? 0) > 0 &&
      (value.requestId === undefined || typeof value.requestId === 'string')
    ) {
      return value as AccountCleanupMessage;
    }
  } catch {
    // 下で null を返す
  }
  return null;
}

/**
 * SQS のイベントを処理する関数を作ります（#13）。
 * 失敗したメッセージだけを返し（ReportBatchItemFailures）、SQS に再配信させます。
 * 再試行の間隔は、メッセージが次に受け取れるようになるまでの時間を変えて決めます。
 *
 * @param deps - ジョブの実行・退会の後片付け・キュー・ロガー
 * @returns SQS のイベントのハンドラー
 */
export function createSqsJobHandler(deps: {
  jobRun: Pick<JobRun, 'execute'>;
  /** 退会の後片付け（#30）。 */
  accountCleanup: Pick<AccountCleanup, 'execute'>;
  queue: Pick<JobQueue, 'delay'>;
  logger: Logger;
}) {
  const delay = async (record: SQSRecord, seconds: number) => {
    await deps.queue.delay(record.receiptHandle, seconds).catch((error: unknown) => {
      // 間隔を変えられなくても、可視性タイムアウトの後に再配信される
      deps.logger.warn('job_retry_delay_failed', { error: serializeError(error) });
    });
  };

  const handleRecord = async (record: SQSRecord): Promise<boolean> => {
    const cleanup = parseAccountCleanupMessage(record.body);
    if (cleanup) {
      return runWithLogContext({ requestId: cleanup.requestId, userId: cleanup.userId }, async () => {
        const outcome = await deps.accountCleanup.execute(
          new AccountCleanupDto(cleanup, Number(record.attributes.ApproximateReceiveCount)),
        );
        if (outcome.action === 'done') return true;
        await delay(record, outcome.delaySeconds);
        return false;
      });
    }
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
          const outcome = await deps.jobRun.execute(new JobRunDto(message, receiveCount));
          if (outcome.action === 'done') return true;
          await delay(record, outcome.delaySeconds);
          return false;
        } catch (error) {
          // ジョブの状態を読めないなど（Valkey が使えない）、再配信で再試行する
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
