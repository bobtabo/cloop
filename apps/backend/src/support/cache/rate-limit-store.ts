/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 回数制限の数え先のインターフェースです（#29、実装は Valkey）。
 * 使えないとき（接続の失敗など）は例外を投げます。
 * 呼び出し側は制限を確かめずに処理を続けます（#29・#23）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface RateLimitStore {
  /**
   * キーの回数を 1 増やします。
   * 最初の 1 回で、キーに保持期間を設けます。
   *
   * @param key - 数えるキー
   * @param windowSeconds - 数える期間（秒）
   * @returns 増やした後の回数
   */
  hit(key: string, windowSeconds: number): Promise<number>;
}
