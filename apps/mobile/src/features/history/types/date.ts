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
 * 年月を表示用にします（例：2026年4月）。
 *
 * @param options - 年と月
 * @returns 表示用の文字列
 */
export const formatMonth = ({ year, month }: YearMonth) => `${year}年${month}月`;
