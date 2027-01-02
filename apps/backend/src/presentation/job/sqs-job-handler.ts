/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { SQSBatchResponse, SQSEvent, SQSRecord } from 'aws-lambda';

import type { ApprovalMessageUpdate } from '../../application/admin/approval-message-update';
import type { ApprovalRequestNotify } from '../../application/admin/approval-request-notify';
import type { ChatApproval } from '../../application/admin/chat-approval';
import { ApprovalMessageUpdateDto } from '../../application/admin/dto/approval-message-update-dto';
import { ApprovalRequestNotifyDto } from '../../application/admin/dto/approval-request-notify-dto';
import { ChatApprovalDto } from '../../application/admin/dto/chat-approval-dto';
import type { AccountCleanup } from '../../application/job/account-cleanup';
import { AccountCleanupDto } from '../../application/job/dto/account-cleanup-dto';
import { JobRunDto } from '../../application/job/dto/job-run-dto';
import type { JobRun } from '../../application/job/job-run';
import type { Logger } from '../../support/logging/logger';
import {
  isJobType,
  type AccountCleanupMessage,
  type ApprovalInteractionMessage,
  type ApprovalJobMessage,
  type ApprovalMessageUpdateMessage,
  type ApprovalRequestMessage,
  type JobMessage,
} from '../../domain/job';
import { assign } from '../../support/mappers/assign';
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
 * 管理サイトの利用申請の通知・承認の操作・通知への反映のメッセージを読み取ります（#230）。
 * 形が違えば null を返します。
 *
 * @param body - メッセージの本文
 * @returns 利用申請の通知・承認の操作・通知への反映のメッセージ
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function parseApprovalMessage(body: string): ApprovalJobMessage | null {
  try {
    const value = JSON.parse(body) as
      Partial<ApprovalInteractionMessage> | Partial<ApprovalRequestMessage> | Partial<ApprovalMessageUpdateMessage>;
    const common =
      Number.isSafeInteger(value.accountId) &&
      (value.accountId ?? 0) > 0 &&
      (value.requestId === undefined || typeof value.requestId === 'string');
    if (common && value.kind === 'approval_request') return value as ApprovalRequestMessage;
    if (common && value.kind === 'approval_message_update') return value as ApprovalMessageUpdateMessage;
    if (
      common &&
      value.kind === 'approval_interaction' &&
      (value.result === 'approved' || value.result === 'rejected') &&
      typeof value.chatUserId === 'string' &&
      typeof value.responseUrl === 'string' &&
      (value.pressedAt === undefined || Number.isSafeInteger(value.pressedAt))
    ) {
      return value as ApprovalInteractionMessage;
    }
  } catch {
    // 下で null を返す
  }
  return null;
}

/** 利用申請の通知・承認の操作の処理。 */
type ApprovalHandlers = {
  approvalRequestNotify: Pick<ApprovalRequestNotify, 'execute'>;
  chatApproval: Pick<ChatApproval, 'execute'>;
  approvalMessageUpdate: Pick<ApprovalMessageUpdate, 'execute'>;
  logger: Logger;
};

/**
 * 利用申請の通知・承認の操作のメッセージを処理します。
 * 失敗（Slack・DB が使えない）は再配信で再試行します。
 *
 * @param deps - 利用申請の通知・承認の操作の処理
 * @param message - メッセージ
 * @param receiveCount - 受信回数
 * @returns 処理を終えたら true（再配信しない）
 */
const runApprovalMessage = (
  deps: ApprovalHandlers,
  message: ApprovalJobMessage,
  receiveCount: number,
): Promise<boolean> =>
  runWithLogContext({ requestId: message.requestId }, async () => {
    try {
      if (message.kind === 'approval_request') {
        await deps.approvalRequestNotify.execute(new ApprovalRequestNotifyDto(message.accountId));
      } else if (message.kind === 'approval_message_update') {
        await deps.approvalMessageUpdate.execute(new ApprovalMessageUpdateDto(message.accountId));
      } else {
        const { kind: _kind, requestId: _requestId, ...approval } = message;
        await deps.chatApproval.execute(assign(new ChatApprovalDto(), approval));
      }
      return true;
    } catch (error) {
      deps.logger.error('approval_job_failed', {
        kind: message.kind,
        account_id: message.accountId,
        receive_count: receiveCount,
        error: serializeError(error),
      });
      return false;
    }
  });

/**
 * SQS のイベントを処理する関数を作ります（#13）。
 * 失敗したメッセージだけを返し（ReportBatchItemFailures）、SQS に再配信させます。
 * 再試行の間隔は、メッセージが次に受け取れるようになるまでの時間を変えて決めます。
 *
 * @param deps - ジョブの実行・退会の後片付け・利用申請の通知・承認の操作・キュー・ロガー
 * @returns SQS のイベントのハンドラー
 */
export function createSqsJobHandler(deps: {
  jobRun: Pick<JobRun, 'execute'>;
  /** 退会の後片付け（#30）。 */
  accountCleanup: Pick<AccountCleanup, 'execute'>;
  approvalRequestNotify: Pick<ApprovalRequestNotify, 'execute'>;
  chatApproval: Pick<ChatApproval, 'execute'>;
  /** 管理サイトで決めた利用申請の、チャットの通知への反映。 */
  approvalMessageUpdate: Pick<ApprovalMessageUpdate, 'execute'>;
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
    const approval = parseApprovalMessage(record.body);
    if (approval) return runApprovalMessage(deps, approval, Number(record.attributes.ApproximateReceiveCount));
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
