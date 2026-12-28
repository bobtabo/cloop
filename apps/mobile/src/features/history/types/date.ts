/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 着用日（YYYY-MM-DD）を扱う関数。
 * 端末のタイムゾーンに左右されないよう、日付の文字列のまま計算する。
 */

const weekdays = ['日', '月', '火', '水', '木', '金', '土'] as const;

export type YearMonth = { year: number; month: number };

/**
 * 日付（YYYY-MM-DD）を、年・月・日にします。
 *
 * @param date - 日付
 * @returns 年・月・日
 */
export const parseDate = (date: string) => {
  const [year, month, day] = date.split('-').map(Number);
  return { year, month, day };
};

/**
 * 年・月・日を、日付（YYYY-MM-DD）にします。
 *
 * @param year - 年
 * @param month - 月
 * @param day - 日
 * @returns 日付
 */
export const toDateString = (year: number, month: number, day: number) =>
  `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

/**
 * 曜日（0：日曜）を返します。
 *
 * @param date - 日付
 * @returns 曜日
 */
export const weekdayOf = (date: string) => {
  const { year, month, day } = parseDate(date);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
};

/**
 * 月の日数を返します。
 *
 * @param options - 年と月
 * @returns 日数
 */
export const daysInMonth = ({ year, month }: YearMonth) => new Date(Date.UTC(year, month, 0)).getUTCDate();

/**
 * 月をずらします。
 *
 * @param options - 年と月
 * @param offset - ずらす月数
 * @returns ずらした年と月
 */
export const shiftMonth = ({ year, month }: YearMonth, offset: number): YearMonth => {
  const index = year * 12 + (month - 1) + offset;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
};

export const weekdayLabels = weekdays;

/**
 * 日付を表示用にします（例：2026年4月15日（水））。
 *
 * @param date - 日付
 * @returns 表示用の文字列
 */
export const formatDate = (date: string) => {
  const { year, month, day } = parseDate(date);
  return `${year}年${month}月${day}日（${weekdays[weekdayOf(date)]}）`;
};

/**
 * 年月を表示用にします（例：2026年4月）。
 *
 * @param options - 年と月
 * @returns 表示用の文字列
 */
export const formatMonth = ({ year, month }: YearMonth) => `${year}年${month}月`;

/**
 * 今日（YYYY-MM-DD、端末の日付）を返します。
 *
 * @returns 今日の日付
 */
export const today = () => {
  const now = new Date();
  return toDateString(now.getFullYear(), now.getMonth() + 1, now.getDate());
};

/**
 * date の days 日後（YYYY-MM-DD）を返します。
 *
 * @param date - 日付
 * @param days - 日数
 * @returns 日付
 */
export const addDays = (date: string, days: number) => {
  const { year, month, day } = parseDate(date);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  return toDateString(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate());
};

/**
 * 日付を、年を省いた表示用にします（例：12/21（月））。
 *
 * @param date - 日付
 * @returns 表示用の文字列
 */
export const formatShortDate = (date: string) => {
  const { month, day } = parseDate(date);
  return `${month}/${day}（${weekdays[weekdayOf(date)]}）`;
};
