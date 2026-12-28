/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 設定の誤りのエラークラスです。
 * 起動時に投げ、足りない名前をまとめて知らせます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ConfigError extends Error {
  /**
   * コンストラクタです。
   *
   * @param problems - 誤りの一覧
   */
  constructor(readonly problems: readonly string[]) {
    super(`設定に誤りがあります: ${problems.join(', ')}`);
    this.name = 'ConfigError';
  }
}
