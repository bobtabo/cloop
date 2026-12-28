/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { EnvSource } from './config';

/**
 * 環境変数を読み、足りない値・誤った値を集めるクラスです。
 * 誤りがあっても読み続け、最後に `problems` でまとめて知らせます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class EnvReader {
  /** 足りない値・誤った値の一覧 */
  readonly problems: string[] = [];

  /**
   * コンストラクタです。
   *
   * @param env - 環境変数
   */
  constructor(private readonly env: EnvSource) {}

  /**
   * 足りない値・誤った値を足します。
   *
   * @param problem - 誤りの説明
   */
  report(problem: string): void {
    this.problems.push(problem);
  }

  /**
   * 必須の文字列を読みます。
   *
   * @param name - 環境変数の名前
   * @param fallback - 省略したときの値（省略すると必須）
   * @returns 値
   */
  text(name: string, fallback?: string): string {
    const value = this.env[name]?.trim();
    if (value) return value;
    if (fallback !== undefined) return fallback;
    this.report(`${name} がありません`);
    return '';
  }

  /**
   * 任意の文字列を読みます。
   *
   * @param name - 環境変数の名前
   * @returns 値（無ければ null）
   */
  optional(name: string): string | null {
    return this.env[name]?.trim() || null;
  }

  /**
   * ポート番号を読みます。
   *
   * @param name - 環境変数の名前
   * @param fallback - 省略したときの値（省略すると必須）
   * @returns ポート番号
   */
  port(name: string, fallback?: number): number {
    const raw = this.env[name]?.trim();
    if (!raw) {
      if (fallback !== undefined) return fallback;
      this.report(`${name} がありません`);
      return 0;
    }
    const value = Number(raw);
    if (!Number.isInteger(value) || value < 1 || value > 65535) {
      this.report(`${name} はポート番号（1〜65535）にしてください`);
    }
    return value;
  }

  /**
   * true・false を読みます。
   *
   * @param name - 環境変数の名前
   * @param fallback - 省略したときの値
   * @returns 値
   */
  flag(name: string, fallback: boolean): boolean {
    const raw = this.env[name]?.trim();
    if (!raw) return fallback;
    if (raw === 'true' || raw === 'false') return raw === 'true';
    this.report(`${name} は true か false にしてください`);
    return fallback;
  }

  /**
   * 範囲を決めた整数を読みます。
   *
   * @param name - 環境変数の名前
   * @param range - 最小・最大（最大は省略できる）
   * @param fallback - 省略したとき・誤っていたときの値
   * @param message - 誤っていたときの説明
   * @returns 値
   */
  integer(name: string, range: { min: number; max?: number }, fallback: number, message: string): number {
    const raw = this.env[name]?.trim();
    if (!raw) return fallback;
    const value = Number(raw);
    if (!Number.isInteger(value) || value < range.min || (range.max !== undefined && value > range.max)) {
      this.report(message);
      return fallback;
    }
    return value;
  }

  /**
   * 1 以上の整数を読みます。
   *
   * @param name - 環境変数の名前
   * @param fallback - 省略したときの値
   * @returns 値
   */
  positiveInt(name: string, fallback: number): number {
    return this.integer(name, { min: 1 }, fallback, `${name} は 1 以上の整数にしてください`);
  }

  /**
   * 決めた値のどれかを読みます。
   *
   * @param name - 環境変数の名前
   * @param values - 選べる値
   * @param fallback - 省略したとき・誤っていたときの値
   * @returns 値
   */
  oneOf<T extends string>(name: string, values: readonly T[], fallback: T): T {
    const raw = this.env[name]?.trim();
    if (!raw) return fallback;
    if ((values as readonly string[]).includes(raw)) return raw as T;
    this.report(`${name} は ${values.join('・')} のどれかにしてください`);
    return fallback;
  }

  /**
   * すべて指定するか、すべて省くかの組を読みます。
   *
   * @param label - 誤りの説明に使う組の名前
   * @param names - 環境変数の名前
   * @param required - 必須か
   * @returns 名前と値の組（省いたとき・足りないときは null）
   */
  group<N extends string>(label: string, names: readonly N[], required: boolean): Record<N, string> | null {
    const values = names.map((name) => this.optional(name));
    if (values.every((value) => value === null)) {
      if (required) this.report(`${names.join('・')} がありません`);
      return null;
    }
    const missing = names.filter((_, index) => values[index] === null);
    if (missing.length > 0) {
      this.report(`${missing.join('・')} がありません（${label}の設定はすべて指定してください）`);
      return null;
    }
    return Object.fromEntries(names.map((name, index) => [name, values[index] as string])) as Record<N, string>;
  }
}
