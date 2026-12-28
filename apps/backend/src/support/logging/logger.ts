/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/** ログの項目（JSON 1 行の各項目、#49）。 */
export type LogFields = Record<string, unknown>;

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

/**
 * ログの出力先のインターフェースです（#49）。
 * リクエスト ID・ユーザー ID は、リクエストの文脈から自動で付きます。
 * 秘密情報（API キー・クライアントシークレット）とメールアドレスは渡しません（#29・#49）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface Logger {
  /**
   * debug のログを出します。
   *
   * @param message - ログのメッセージ
   * @param fields - ログに足す項目
   */
  debug(message: string, fields?: LogFields): void;
  /**
   * info のログを出します。
   *
   * @param message - ログのメッセージ
   * @param fields - ログに足す項目
   */
  info(message: string, fields?: LogFields): void;
  /**
   * warn のログを出します。
   *
   * @param message - ログのメッセージ
   * @param fields - ログに足す項目
   */
  warn(message: string, fields?: LogFields): void;
  /**
   * error のログを出します。
   *
   * @param message - ログのメッセージ
   * @param fields - ログに足す項目
   */
  error(message: string, fields?: LogFields): void;
}
