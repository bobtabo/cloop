/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ChatRequest } from '../valueobject/chat-request';

/**
 * チャット（Slack）から届いたリクエストの署名の確認のインターフェースです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface ChatRequestVerifier {
  /**
   * チャットから届いたリクエストかを、署名と送った日時で確かめます。
   *
   * @param request - 届いたリクエスト
   * @returns チャットから届いたリクエストなら true
   */
  verify(request: ChatRequest): boolean;
}
