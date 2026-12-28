/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/** 冪等キーで保持する、最初のリクエストの結果。 */
export type StoredResponse = {
  status: number;
  contentType: string | null;
  body: string;
};

/**
 * 冪等キーの状態。
 * started は「このリクエストが最初で、処理を始めてよい」。
 */
export type IdempotencyBeginResult =
  { state: 'started' } | { state: 'processing' } | { state: 'completed'; response: StoredResponse };

/**
 * 冪等キーの保持先のインターフェースです（#33「二重送信の防止」、実装は Valkey）。
 * 使えないときは例外を投げます。
 * 呼び出し側は冪等キーを確かめずに処理します（#33）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface IdempotencyStore {
  /**
   * キーが無ければ「処理中」として保持期間付きで置きます（SET NX）。
   * あれば、処理中か、保持した結果を返します。
   *
   * @param key - 冪等キー
   * @param lockSeconds - 処理中の保持期間（秒）
   * @returns started（置いた）・processing（処理中）・completed（保持した結果）のいずれか
   */
  begin(key: string, lockSeconds: number): Promise<IdempotencyBeginResult>;
  /**
   * 処理の結果を、保持期間付きで置き換えます。
   *
   * @param key - 冪等キー
   * @param response - 保持する応答
   * @param ttlSeconds - 保持期間（秒）
   */
  complete(key: string, response: StoredResponse, ttlSeconds: number): Promise<void>;
  /**
   * 処理に失敗したとき、キーを消して再試行できるようにします。
   *
   * @param key - 冪等キー
   */
  release(key: string): Promise<void>;
}
