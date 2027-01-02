/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ApprovalMessageState } from '../../../domain/notification/valueobject/approval-message-state';
import type { ApprovalReply } from '../../../domain/notification/valueobject/approval-reply';
import type { ApprovalRequestVo } from '../../../domain/notification/valueobject/approval-request-vo';

/** 承認・拒否のボタンの action_id。 */
export const APPROVE_ACTION_ID = 'staff_approve';
export const REJECT_ACTION_ID = 'staff_reject';

/** Slack のメッセージ（Block Kit）。 */
export type SlackMessage = { text: string; blocks?: unknown[] };

/**
 * Slack の mrkdwn で特別な意味を持つ文字を、文字として出るようにします。
 *
 * @param value - 文字列
 * @returns 置き換えた文字列
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export const escapeMrkdwn = (value: string): string =>
  value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/**
 * 日時を、見る人のタイムゾーンで出す Slack の書式にします。
 *
 * @param date - 日時
 * @returns Slack の日時の書式
 */
const slackDate = (date: Date): string =>
  `<!date^${Math.floor(date.getTime() / 1000)}^{date_num} {time}|${date.toISOString()}>`;

/**
 * 利用申請の通知のメッセージ（承認・拒否のボタン付き）を作ります。
 *
 * @param request - 利用申請
 * @returns Slack のメッセージ
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function approvalRequestMessage(request: ApprovalRequestVo): SlackMessage {
  const who =
    request.name === null
      ? escapeMrkdwn(request.email)
      : `${escapeMrkdwn(request.name)}（${escapeMrkdwn(request.email)}）`;
  const value = String(request.accountId);
  return {
    text: `管理サイトの利用申請：${who}`,
    blocks: [
      { type: 'section', text: { type: 'mrkdwn', text: `*管理サイトの利用申請*\n${who}` } },
      { type: 'context', elements: [{ type: 'mrkdwn', text: `申請日時：${slackDate(request.requestedAt)}` }] },
      {
        type: 'actions',
        elements: [
          {
            type: 'button',
            action_id: APPROVE_ACTION_ID,
            style: 'primary',
            text: { type: 'plain_text', text: '承認' },
            value,
          },
          {
            type: 'button',
            action_id: REJECT_ACTION_ID,
            style: 'danger',
            text: { type: 'plain_text', text: '拒否' },
            value,
            confirm: {
              title: { type: 'plain_text', text: '利用申請を拒否しますか？' },
              text: { type: 'plain_text', text: '拒否したアカウントは、管理サイトにログインできなくなります。' },
              confirm: { type: 'plain_text', text: '拒否する' },
              deny: { type: 'plain_text', text: 'やめる' },
            },
          },
        ],
      },
    ],
  };
}

/**
 * 利用申請の、決まったあとのメッセージ（ボタンなし）を作ります。
 *
 * @param state - 決まった内容（承認・拒否、または削除）
 * @returns メッセージ
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function approvalDecidedMessage(state: ApprovalMessageState): SlackMessage {
  const [text, dateLabel, date] =
    state.kind === 'deleted'
      ? [
          `${escapeMrkdwn(state.accountName)} さんのアカウントを、${escapeMrkdwn(state.operatorName)} さんが削除しました`,
          '削除日時',
          state.deletedAt,
        ]
      : [
          `${escapeMrkdwn(state.accountName)} さんの利用申請を、${escapeMrkdwn(state.approverName)} さんが${state.result === 'approved' ? '承認しました' : '拒否しました'}`,
          '承認日時',
          state.decidedAt,
        ];
  return {
    text,
    blocks: [
      { type: 'section', text: { type: 'mrkdwn', text: `*管理サイトの利用申請*\n${text}` } },
      { type: 'context', elements: [{ type: 'mrkdwn', text: `${dateLabel}：${slackDate(date)}` }] },
    ],
  };
}

/**
 * 承認・拒否の操作への返信を作ります。
 * 承認・拒否したときは通知のメッセージを結果に書き換え、できなかったときは押した人にだけ知らせます。
 *
 * @param reply - 返信の内容
 * @returns response_url に送る本文
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function approvalReplyBody(reply: ApprovalReply): Record<string, unknown> {
  if (reply.kind === 'decided') return { replace_original: true, ...approvalDecidedMessage(reply) };
  const messages = {
    insufficient_role:
      '利用申請を承認・拒否できるのは、管理サイトの Administrator だけです（Slack のメールアドレスで確かめています）。',
    already_decided: 'この利用申請は、すでに承認または拒否されています。',
    not_found: 'この利用申請のアカウントは見つかりません。',
  } as const;
  return { response_type: 'ephemeral', replace_original: false, text: messages[reply.kind] };
}
