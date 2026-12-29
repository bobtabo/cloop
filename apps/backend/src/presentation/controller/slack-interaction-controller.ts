/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';

import { ChatInteractionAccept } from '../../application/admin/chat-interaction-accept';
import { ChatInteractionAcceptDto } from '../../application/admin/dto/chat-interaction-accept-dto';
import type { JobQueue } from '../../domain/job/gateway/job-queue';
import type { ChatRequestVerifier } from '../../domain/notification/gateway/chat-request-verifier';
import type { AppEnv } from '../http/env';
import { parseSlackApproval } from '../http/slack-interaction-payload';

/** Controller の依存。 */
export type SlackInteractionControllerDeps = {
  /** Slack の署名の確認（Slack App の設定が無ければ null）。 */
  chatVerifier: ChatRequestVerifier | null;
  /** 承認・拒否の操作のキュー。 */
  jobQueue: Pick<JobQueue, 'sendApprovalInteraction'>;
};

/**
 * Slack からの操作（利用申請の承認・拒否のボタン）の Controller クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class SlackInteractionController {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存
   */
  constructor(private readonly deps: SlackInteractionControllerDeps) {}

  /**
   * Slack からの操作を受け付けます。
   *
   * @param c - Hono のコンテキスト
   * @returns 受け付けの応答（本文は空）
   */
  async handle(c: Context<AppEnv>) {
    const body = await c.req.text();
    const dto = new ChatInteractionAcceptDto(
      {
        body,
        timestamp: c.req.header('X-Slack-Request-Timestamp') ?? null,
        signature: c.req.header('X-Slack-Signature') ?? null,
      },
      parseSlackApproval(body),
      c.get('requestId'),
    );
    await new ChatInteractionAccept(this.deps.chatVerifier, this.deps.jobQueue).execute(dto);
    return c.body(null, 200);
  }
}
