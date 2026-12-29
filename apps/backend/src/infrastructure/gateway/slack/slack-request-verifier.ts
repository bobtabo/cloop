/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createHmac, timingSafeEqual } from 'node:crypto';

import type { ChatRequestVerifier } from '../../../domain/notification/gateway/chat-request-verifier';
import type { ChatRequest } from '../../../domain/notification/valueobject/chat-request';

/** 受け付ける、送った日時と現在の日時の差（秒）。 */
const TOLERANCE_SECONDS = 5 * 60;

/**
 * Slack の署名（Signing Secret の HMAC-SHA256）で、Slack からのリクエストかを確かめるクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class SlackRequestVerifier implements ChatRequestVerifier {
  /**
   * コンストラクタです。
   *
   * @param signingSecret - Slack App の Signing Secret（秘密情報）
   * @param now - 現在の日時
   */
  constructor(
    private readonly signingSecret: string,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /**
   * {@inheritDoc ChatRequestVerifier.verify}
   */
  verify(request: ChatRequest): boolean {
    const { timestamp, signature } = request;
    if (timestamp === null || signature === null || !/^\d{1,12}$/.test(timestamp)) return false;
    // 古いリクエストの再送（リプレイ）は受け付けない
    if (Math.abs(this.now().getTime() / 1000 - Number(timestamp)) > TOLERANCE_SECONDS) return false;
    const expected = Buffer.from(
      `v0=${createHmac('sha256', this.signingSecret).update(`v0:${timestamp}:${request.body}`).digest('hex')}`,
    );
    const actual = Buffer.from(signature);
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  }
}
