/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ChatApprovalDto } from '../../application/admin/dto/chat-approval-dto';
import { assign } from '../../support/mappers/assign';

/** 承認・拒否のボタンの action_id と結果の対応（Slack のメッセージの作りと合わせる）。 */
const RESULTS = {
  staff_approve: 'approved',
  staff_reject: 'rejected',
  // 名前を変える前に送った通知のボタンも受け付ける
  management_account_approve: 'approved',
  management_account_reject: 'rejected',
} as const;

/** Slack が発行する、操作への返信の URL の始まり。 */
const RESPONSE_URL_PREFIX = 'https://hooks.slack.com/';

/** Slack のインタラクティブな操作の内容（使う項目だけ）。 */
type SlackPayload = {
  type?: unknown;
  user?: { id?: unknown };
  response_url?: unknown;
  actions?: { action_id?: unknown; value?: unknown }[];
};

/**
 * Slack の操作の本文（application/x-www-form-urlencoded の payload）から、承認・拒否の操作を読み取ります。
 * 承認・拒否のボタン以外の操作・読み取れない本文は null を返します（200 で受け流す）。
 *
 * @param body - 受け取ったままの本文
 * @returns 承認・拒否の操作。
 * 読み取れなければ null
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function parseSlackApproval(body: string): ChatApprovalDto | null {
  let payload: SlackPayload;
  try {
    payload = JSON.parse(new URLSearchParams(body).get('payload') ?? '') as SlackPayload;
  } catch {
    return null;
  }
  const action = payload.actions?.[0];
  const actionId = typeof action?.action_id === 'string' ? action.action_id : '';
  const result = Object.hasOwn(RESULTS, actionId) ? RESULTS[actionId as keyof typeof RESULTS] : null;
  const accountId =
    typeof action?.value === 'string' && /^[1-9]\d{0,15}$/.test(action.value) ? Number(action.value) : null;
  const chatUserId = payload.user?.id;
  const responseUrl = payload.response_url;
  if (
    payload.type !== 'block_actions' ||
    result === null ||
    accountId === null ||
    typeof chatUserId !== 'string' ||
    typeof responseUrl !== 'string' ||
    !responseUrl.startsWith(RESPONSE_URL_PREFIX)
  ) {
    return null;
  }
  return assign(new ChatApprovalDto(), { accountId, result, chatUserId, responseUrl });
}
