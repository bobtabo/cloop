/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AsyncLocalStorage } from 'node:async_hooks';

import type { LogFields, Logger, LogLevel } from '../../support/logging/logger';

/** リクエスト（またはジョブ）の文脈。ログに自動で付ける（#49）。 */
export type LogContext = {
  requestId?: string;
  userId?: string | number;
  jobId?: string;
};

const storage = new AsyncLocalStorage<LogContext>();

/**
 * 文脈を設定して fn を動かします。fn の中（非同期の続きを含む）のログに、文脈の項目が付きます。
 *
 * @param context - ログの文脈（リクエスト ID・ユーザー ID・ジョブ ID）
 * @param fn - 文脈の中で動かす処理
 * @returns fn の戻り値
 */
export function runWithLogContext<T>(context: LogContext, fn: () => T): T {
  return storage.run({ ...context }, fn);
}

/**
 * いまの文脈に項目を足します（認証の後にユーザー ID を足すなど）。文脈の外では何もしません。
 *
 * @param fields - 足す項目
 */
export function setLogContext(fields: Partial<LogContext>): void {
  const current = storage.getStore();
  if (current) Object.assign(current, fields);
}

/**
 * いまのログの文脈を返します。
 *
 * @returns ログの文脈。文脈の外では undefined
 */
export function getLogContext(): LogContext | undefined {
  return storage.getStore();
}

const ORDER: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };

/** ログの書き出し先（既定は標準出力。テストで差し替える）。 */
export type LogSink = (line: string) => void;

/**
 * ログの 1 行を標準出力に書きます。
 *
 * @param line - ログの 1 行
 * @returns 書き込んだら true（process.stdout.write の戻り値）
 */
const stdout: LogSink = (line) => process.stdout.write(`${line}\n`);

/**
 * 例外を、ログに出せる項目にします（error のときはスタックトレースを含めます。#49）。
 *
 * @param error - エラー
 * @returns ログに出せる項目
 */
export function serializeError(error: unknown): LogFields {
  if (error instanceof Error) {
    const fields: LogFields = { name: error.name, message: error.message, stack: error.stack };
    if (error.cause !== undefined) fields.cause = serializeError(error.cause);
    return fields;
  }
  return { value: String(error) };
}

/**
 * ログの値を、JSON にできる値にします（例外・bigint などを変換します）。
 *
 * @param value - 値
 * @returns JSON にできる値
 */
const toJson = (value: unknown): unknown => (value instanceof Error ? serializeError(value) : value);

/**
 * JSON 1 行の構造化ログのロガーを作ります（#49）。CloudWatch Logs・コンテナの標準出力で見ます。
 *
 * 共通の項目は、日時（time）・ログレベル（level）・メッセージ（message）・環境（env）・リクエスト ID・ユーザー ID・ジョブ ID です。
 *
 * @param options - 出力するレベル・環境・出力先・現在の日時
 * @returns ロガー
 */
export function createLogger(options: { level: LogLevel; env: string; sink?: LogSink; now?: () => Date }): Logger {
  const sink = options.sink ?? stdout;
  const now = options.now ?? (() => new Date());
  const threshold = ORDER[options.level];

  const write = (level: LogLevel, message: string, fields?: LogFields) => {
    if (ORDER[level] < threshold) return;
    const context = storage.getStore();
    const entry: LogFields = {
      time: now().toISOString(),
      level,
      message,
      env: options.env,
      ...(context?.requestId ? { request_id: context.requestId } : {}),
      ...(context?.userId !== undefined ? { user_id: context.userId } : {}),
      ...(context?.jobId ? { job_id: context.jobId } : {}),
      ...fields,
    };
    let line: string;
    try {
      line = JSON.stringify(entry, (_key, value: unknown) => toJson(value));
    } catch {
      // 循環参照などで JSON にできない項目は捨て、メッセージだけを残す
      line = JSON.stringify({ time: entry.time, level, message, env: options.env, log_error: 'unserializable_fields' });
    }
    sink(line);
  };

  return {
    debug: (message, fields) => write('debug', message, fields),
    info: (message, fields) => write('info', message, fields),
    warn: (message, fields) => write('warn', message, fields),
    error: (message, fields) => write('error', message, fields),
  };
}
