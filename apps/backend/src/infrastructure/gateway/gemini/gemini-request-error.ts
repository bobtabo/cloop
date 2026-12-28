/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 再試行しても変わらない失敗（API キー・モデル名・リクエストの誤り、安全性による拒否）のエラークラスです。
 * ジョブはすぐに失敗にします。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class GeminiRequestError extends Error {
  /**
   * コンストラクタです。
   *
   * @param message - エラーの説明
   */
  constructor(message: string) {
    super(message);
    this.name = 'GeminiRequestError';
  }
}
