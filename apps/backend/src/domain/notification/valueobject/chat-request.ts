/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/** チャット（Slack）から届いたリクエストの、署名の確認に使う値。 */
export type ChatRequest = {
  /** 本文（受け取ったままの文字列）。 */
  body: string;
  /** 送った日時のヘッダーの値（Unix 時間の秒）。 */
  timestamp: string | null;
  /** 署名のヘッダーの値。 */
  signature: string | null;
};
