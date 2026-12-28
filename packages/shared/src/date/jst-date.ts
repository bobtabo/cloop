/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 日付の処理（#31）。
 * 日付の基準は日本時間（Asia/Tokyo）とし、日付の切り替わりは日本時間の 0 時とする。
 * 日本時間には夏時間がないため、UTC に 9 時間を足して求める（Intl のタイムゾーンに頼らず、どの実行環境でも同じ結果にする）。
 */

/** 日付だけの値（`YYYY-MM-DD`）。 */
export type DateString = string;

/**
 * 現在時刻を返す時計のインターフェースです。
 * テストで日付を固定できるよう、今日の判定はこれを受け取ります（#19）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface Clock {
  /**
   * 現在時刻を返します。
   *
   * @returns 現在時刻
   */
  now(): Date;
}

/** 実際の現在時刻を返す時計。 */
export const systemClock: Clock = { now: () => new Date() };

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * 数値を、0 で埋めた文字列にします。
 *
 * @param value - 数値
 * @param length - 桁数
 * @returns 0 で埋めた文字列
 */
const pad = (value: number, length = 2): string => String(value).padStart(length, '0');

/** 扱う年の範囲（`YYYY` の 4 桁で表せる範囲）。 */
const MIN_YEAR = 1;
const MAX_YEAR = 9999;

/**
 * 年・月・日から UTC の Date を作ります（Date.UTC は 0〜99 年を 1900 年代とみなすため、setUTCFullYear で作ります）。
 *
 * @param year - 年
 * @param month - 月（1〜12）
 * @param day - 日
 * @returns UTC の Date
 */
function utcDate(year: number, month: number, day: number): Date {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date;
}

/**
 * UTC の Date を、`YYYY-MM-DD` にします。
 *
 * @param date - UTC の Date
 * @returns 日付
 */
const formatUtc = (date: Date): DateString =>
  `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;

/**
 * 日時を、日本時間の日付（`YYYY-MM-DD`）にします。
 *
 * @param date - 日時
 * @returns 日付
 */
export function toJstDate(date: Date): DateString {
  return formatUtc(new Date(date.getTime() + JST_OFFSET_MS));
}

/**
 * 日時を、日本時間の ISO 8601（例：`2026-12-24T12:00:00+09:00`）にします。
 * ミリ秒は切り捨てます。
 *
 * @param date - 日時
 * @returns ISO 8601 の文字列
 */
export function toJstDateTime(date: Date): string {
  const jst = new Date(date.getTime() + JST_OFFSET_MS);
  const time = `${pad(jst.getUTCHours())}:${pad(jst.getUTCMinutes())}:${pad(jst.getUTCSeconds())}`;
  return `${toJstDate(date)}T${time}+09:00`;
}

/**
 * 日本時間の今日を返します。
 *
 * @param clock - 時計
 * @returns 今日の日付
 */
export function today(clock: Clock = systemClock): DateString {
  return toJstDate(clock.now());
}

/**
 * 日本時間の明日を返します。
 *
 * @param clock - 時計
 * @returns 明日の日付
 */
export function tomorrow(clock: Clock = systemClock): DateString {
  return addDays(today(clock), 1);
}

/**
 * `YYYY-MM-DD` として正しい（実在する）日付かを判定します。
 *
 * @param value - 値
 * @returns 正しい日付なら true
 */
export function isDateString(value: unknown): value is DateString {
  if (typeof value !== 'string') {
    return false;
  }
  const match = DATE_PATTERN.exec(value);
  if (!match) {
    return false;
  }
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (year < MIN_YEAR) {
    return false;
  }
  const date = utcDate(year, month, day);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/**
 * `YYYY-MM-DD` として正しい日付かを確かめます。
 *
 * @param value - 値
 * @throws RangeError 正しくない日付のとき
 */
function assertDateString(value: string): void {
  if (!isDateString(value)) {
    throw new RangeError(`日付の形式（YYYY-MM-DD）ではありません: ${value}`);
  }
}

/**
 * 日付に日数を足します（負の数で引きます）。
 * 日数は整数とし、結果が 0001〜9999 年を外れるときはエラーにします。
 *
 * @param date - 日付
 * @param days - 日数
 * @returns 足した日付
 * @throws RangeError 日数が整数でない・結果が範囲を外れるとき
 */
export function addDays(date: DateString, days: number): DateString {
  if (!Number.isInteger(days)) {
    throw new RangeError(`日数は整数にしてください: ${days}`);
  }
  const [year, month, day] = parts(date);
  const result = new Date(utcDate(year, month, day).getTime() + days * DAY_MS);
  const resultYear = result.getUTCFullYear();
  if (Number.isNaN(resultYear) || resultYear < MIN_YEAR || resultYear > MAX_YEAR) {
    throw new RangeError(`扱える日付（0001-01-01〜9999-12-31）を外れます: ${date} + ${days}`);
  }
  return formatUtc(result);
}

/**
 * 2 つの日付を比べます。
 *
 * @param a - 日付
 * @param b - 日付
 * @returns a が前なら負、同じなら 0、後なら正
 */
export function compareDates(a: DateString, b: DateString): number {
  assertDateString(a);
  assertDateString(b);
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * 日付が日本時間の今日以前かを判定します（着用日の確認など、#3）。
 *
 * @param date - 日付
 * @param clock - 時計
 * @returns 今日以前なら true
 */
export function isOnOrBeforeToday(date: DateString, clock: Clock = systemClock): boolean {
  return compareDates(date, today(clock)) <= 0;
}

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'] as const;

/** 曜日の表示名（日曜から順）。 */
export type Weekday = (typeof WEEKDAYS)[number];

/**
 * 日付を、年・月・日の数値にします。
 *
 * @param date - 日付
 * @returns 年・月・日
 */
function parts(date: DateString): [number, number, number] {
  assertDateString(date);
  return date.split('-').map(Number) as [number, number, number];
}

/**
 * 曜日の番号（0：日曜 〜 6：土曜）を返します。
 *
 * @param date - 日付
 * @returns 曜日の番号
 */
export function weekdayOf(date: DateString): number {
  const [year, month, day] = parts(date);
  return utcDate(year, month, day).getUTCDay();
}

/**
 * 曜日の表示名（例：`水`）を返します。
 *
 * @param date - 日付
 * @returns 曜日の表示名
 */
export function weekdayLabel(date: DateString): Weekday {
  return WEEKDAYS[weekdayOf(date)] as Weekday;
}

/**
 * 日付を、画面の表示用にします（例：`2026年12月24日`、weekday を付けると `2026年12月24日（木）`）。
 *
 * @param date - 日付
 * @param options - 曜日を付けるか
 * @returns 表示用の文字列
 */
export function formatJapaneseDate(date: DateString, options: { weekday?: boolean } = {}): string {
  const [year, month, day] = parts(date);
  const text = `${year}年${month}月${day}日`;
  return options.weekday ? `${text}（${weekdayLabel(date)}）` : text;
}

/**
 * 日付を、年を省いた表示用にします（例：`12/24（木）`）。
 *
 * @param date - 日付
 * @returns 表示用の文字列
 */
export function formatShortDate(date: DateString): string {
  const [, month, day] = parts(date);
  return `${month}/${day}（${weekdayLabel(date)}）`;
}

/**
 * 日付を、入力欄の形（`YYYY/MM/DD`）にします。
 *
 * @param date - 日付
 * @returns 入力欄の文字列
 */
export function formatSlashDate(date: DateString): string {
  assertDateString(date);
  return date.replaceAll('-', '/');
}

/**
 * 入力欄の日付（`YYYY/MM/DD`、月・日は 1 桁でもよい）を、`YYYY-MM-DD` にします。
 *
 * @param value - 入力欄の文字列
 * @returns 日付。
 * 実在しない日付・形式の違うものは null
 */
export function parseSlashDate(value: string): DateString | null {
  const match = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(value.trim());
  if (!match) {
    return null;
  }
  const date = `${match[1]}-${pad(Number(match[2]))}-${pad(Number(match[3]))}`;
  return isDateString(date) ? date : null;
}
