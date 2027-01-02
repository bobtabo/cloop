/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ChatNotifier } from '../../../domain/notification/gateway/chat-notifier';
import type { ApprovalMessageState } from '../../../domain/notification/valueobject/approval-message-state';
import type { ApprovalReply } from '../../../domain/notification/valueobject/approval-reply';
import type { ApprovalRequestVo } from '../../../domain/notification/valueobject/approval-request-vo';
import type { ChatMessageRef } from '../../../domain/notification/valueobject/chat-message-ref';
import { ExternalServiceError } from '../../../errors/external-service-error';
import type { ExternalFetch } from '../common/external-fetch';
import { approvalDecidedMessage, approvalReplyBody, approvalRequestMessage } from './slack-message';

/** Slack の Web API の URL。 */
const SLACK_API_URL = 'https://slack.com/api';

/** Slack が発行する、操作への返信の URL の始まり。 */
export const SLACK_RESPONSE_URL_PREFIX = 'https://hooks.slack.com/';

/** 1 回の呼び出しのタイムアウト（ミリ秒）。 */
const TIMEOUT_MS = 5000;

/** Slack App の設定。 */
export type SlackOptions = {
  /** Bot のトークン（秘密情報）。 */
  botToken: string;
  /** 利用申請を通知するチャンネルの ID。 */
  approvalChannelId: string;
};

/** Slack の Web API の応答。 */
type SlackApiResponse = {
  ok?: boolean;
  error?: string;
  user?: { profile?: { email?: unknown } };
  /** 送ったメッセージのチャンネル（chat.postMessage）。 */
  channel?: unknown;
  /** 送ったメッセージの ID（chat.postMessage）。 */
  ts?: unknown;
};

/**
 * Slack App（Block Kit）で通知する ChatNotifier クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class SlackChatNotifier implements ChatNotifier {
  /**
   * コンストラクタです。
   *
   * @param fetch - 外部 API の呼び出し
   * @param options - Slack App の設定
   */
  constructor(
    private readonly fetch: ExternalFetch,
    private readonly options: SlackOptions,
  ) {}

  /**
   * {@inheritDoc ChatNotifier.postApprovalRequest}
   */
  async postApprovalRequest(request: ApprovalRequestVo): Promise<ChatMessageRef | null> {
    const body = await this.callApi('chat.postMessage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ channel: this.options.approvalChannelId, ...approvalRequestMessage(request) }),
    });
    return typeof body.channel === 'string' && typeof body.ts === 'string'
      ? { channel: body.channel, messageId: body.ts }
      : null;
  }

  /**
   * {@inheritDoc ChatNotifier.updateApprovalMessage}
   */
  async updateApprovalMessage(message: ChatMessageRef, state: ApprovalMessageState): Promise<void> {
    // 通知を消していても、承認・拒否は決まっているので失敗にしない
    await this.callApi(
      'chat.update',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ channel: message.channel, ts: message.messageId, ...approvalDecidedMessage(state) }),
      },
      ['message_not_found'],
    );
  }

  /**
   * {@inheritDoc ChatNotifier.findUserEmail}
   */
  async findUserEmail(chatUserId: string): Promise<string | null> {
    const body = await this.callApi(`users.info?user=${encodeURIComponent(chatUserId)}`, { method: 'GET' }, [
      'user_not_found',
    ]);
    const email = body.user?.profile?.email;
    return typeof email === 'string' && email !== '' ? email : null;
  }

  /**
   * {@inheritDoc ChatNotifier.reply}
   */
  async reply(responseUrl: string, reply: ApprovalReply): Promise<void> {
    // 署名を確かめた操作の URL だけを受け取るが、Slack 以外には送らない
    if (!responseUrl.startsWith(SLACK_RESPONSE_URL_PREFIX)) {
      throw new ExternalServiceError('slack', { message: 'response_url が Slack のものではありません' });
    }
    const response = await this.fetch(
      responseUrl,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify(approvalReplyBody(reply)),
      },
      // 返信の URL は、それだけで返信できる秘密情報のため、ログに出さない
      { service: 'slack', timeoutMs: TIMEOUT_MS, secretPath: true },
    );
    if (!response.ok) throw new ExternalServiceError('slack', { message: `response_url: ${response.status}` });
  }

  /**
   * Slack の Web API を呼びます。
   *
   * @param method - API のメソッド（クエリを含む）
   * @param init - リクエスト
   * @param acceptedErrors - 失敗として扱わない Slack のエラー
   * @returns 応答の本文
   * @throws ExternalServiceError 呼べない・Slack がエラーを返したとき
   */
  private async callApi(
    method: string,
    init: RequestInit,
    acceptedErrors: readonly string[] = [],
  ): Promise<SlackApiResponse> {
    const response = await this.fetch(
      `${SLACK_API_URL}/${method}`,
      {
        ...init,
        headers: { ...(init.headers as Record<string, string>), Authorization: `Bearer ${this.options.botToken}` },
      },
      { service: 'slack', timeoutMs: TIMEOUT_MS, retries: 1 },
    );
    if (response.status === 429) throw new ExternalServiceError('slack', { rateLimited: true });
    if (!response.ok) throw new ExternalServiceError('slack', { message: `${method}: ${response.status}` });
    const body = (await response.json()) as SlackApiResponse;
    if (body.ok !== true && !acceptedErrors.includes(body.error ?? '')) {
      throw new ExternalServiceError('slack', { message: `${method}: ${body.error ?? 'unknown_error'}` });
    }
    return body;
  }
}
