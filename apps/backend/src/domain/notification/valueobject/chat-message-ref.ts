/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/** チャット（Slack）に送ったメッセージ（あとで書き換えるために覚える）。 */
export type ChatMessageRef = {
  /** チャンネルの ID。 */
  channel: string;
  /** メッセージの ID（Slack の ts）。 */
  messageId: string;
};
