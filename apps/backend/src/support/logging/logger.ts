/** ログの項目（JSON 1 行の各項目。#49）。 */
export type LogFields = Record<string, unknown>;

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

/**
 * ログの出力先（#49）。リクエスト ID・ユーザー ID は、リクエストの文脈から自動で付く（infrastructure/logging）。
 * 秘密情報（API キー・クライアントシークレット）とメールアドレスは渡さない（#29・#49）。
 */
export interface Logger {
  debug(message: string, fields?: LogFields): void;
  info(message: string, fields?: LogFields): void;
  warn(message: string, fields?: LogFields): void;
  error(message: string, fields?: LogFields): void;
}
