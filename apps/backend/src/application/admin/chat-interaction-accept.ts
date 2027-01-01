/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { JobQueue } from '../../domain/job/gateway/job-queue';
import type { ChatRequestVerifier } from '../../domain/notification/gateway/chat-request-verifier';
import { UnauthenticatedError } from '../../errors/unauthenticated-error';
import type { ChatInteractionAcceptDto } from './dto/chat-interaction-accept-dto';

/**
 * チャット（Slack）からの操作を受け付ける UseCase クラスです。
 * チャットは 3 秒以内の応答を求めるため、署名を確かめたらワーカーに渡します。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ChatInteractionAccept {
  /**
   * コンストラクタです。
   *
   * @param verifier - 署名の確認（チャットの設定が無ければ null）
   * @param jobQueue - 承認・拒否の操作のキュー
   */
  constructor(
    private readonly verifier: ChatRequestVerifier | null,
    private readonly jobQueue: Pick<JobQueue, 'sendApprovalInteraction'>,
  ) {}

  /**
   * 署名を確かめ、承認・拒否の操作をワーカーに渡します。
   *
   * @param dto - 入力の DTO
   * @throws UnauthenticatedError チャットからのリクエストと確かめられないとき
   * @throws ExternalServiceError キューに送れないとき
   */
  async execute(dto: ChatInteractionAcceptDto): Promise<void> {
    if (this.verifier === null) throw new UnauthenticatedError('chat_not_configured');
    if (!this.verifier.verify(dto.request)) throw new UnauthenticatedError('invalid_chat_signature');
    if (dto.approval === null) return;
    await this.jobQueue.sendApprovalInteraction({
      kind: 'approval_interaction',
      ...dto.approval,
      pressedAt: Number(dto.request.timestamp),
      requestId: dto.requestId,
    });
  }
}
