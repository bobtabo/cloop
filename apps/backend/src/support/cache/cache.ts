/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * キャッシュのインターフェースです（#23。実装は Valkey）。失われても再取得・再実行で戻せるデータだけを置きます。
 *
 * - すべてのキーに保持期間（ttlSeconds）を設けます（保持期間のないキーは作りません）
 * - 値は JSON にして保持します
 * - 使えないとき（接続の失敗・タイムアウト）は ExternalServiceError を投げます。キャッシュなしで続けられる用途は optionalCache で包みます
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface Cache {
  /**
   * キーの値を取得します。
   *
   * @param key - キー
   * @returns 値。無ければ null
   */
  get<T>(key: string): Promise<T | null>;
  /**
   * キーに値を保持期間付きで置きます。
   *
   * @param key - キー
   * @param value - 値
   * @param ttlSeconds - 保持期間（秒）
   */
  set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
  /**
   * キーが残っているときだけ、値と保持期間を置き換えます（不可分。消したキーを作り直しません）。
   *
   * @param key - キー
   * @param value - 値
   * @param ttlSeconds - 保持期間（秒）
   * @returns 置き換えたら true
   */
  replace(key: string, value: unknown, ttlSeconds: number): Promise<boolean>;
  /**
   * キーを削除します。
   *
   * @param keys - キーの一覧
   */
  delete(...keys: string[]): Promise<void>;
}
