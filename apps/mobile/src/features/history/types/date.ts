/** 着用日（YYYY-MM-DD）を扱う関数。端末のタイムゾーンに左右されないよう、日付の文字列のまま計算する。 */

const weekdays = ['日', '月', '火', '水', '木', '金', '土'] as const;

export type YearMonth = { year: number; month: number };

export const parseDate = (date: string) => {
  const [year, month, day] = date.split('-').map(Number);
  return { year, month, day };
};

export const toDateString = (year: number, month: number, day: number) =>
  `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

/** 曜日（0: 日曜） */
export const weekdayOf = (date: string) => {
  const { year, month, day } = parseDate(date);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
};

export const daysInMonth = ({ year, month }: YearMonth) => new Date(Date.UTC(year, month, 0)).getUTCDate();

export const shiftMonth = ({ year, month }: YearMonth, offset: number): YearMonth => {
  const index = year * 12 + (month - 1) + offset;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
};

export const weekdayLabels = weekdays;

/** 例: 2026年4月15日（水） */
export const formatDate = (date: string) => {
  const { year, month, day } = parseDate(date);
  return `${year}年${month}月${day}日（${weekdays[weekdayOf(date)]}）`;
};

/** 例: 2026年4月 */
export const formatMonth = ({ year, month }: YearMonth) => `${year}年${month}月`;

/** 季節（3〜5月: 春、6〜8月: 夏、9〜11月: 秋、12〜2月: 冬） */
export const seasons = ['春', '夏', '秋', '冬'] as const;
export type Season = (typeof seasons)[number];
export const seasonOf = (date: string): Season => {
  const { month } = parseDate(date);
  return month >= 3 && month <= 5 ? '春' : month >= 6 && month <= 8 ? '夏' : month >= 9 && month <= 11 ? '秋' : '冬';
};

/** 今日（YYYY-MM-DD。端末の日付） */
export const today = () => {
  const now = new Date();
  return toDateString(now.getFullYear(), now.getMonth() + 1, now.getDate());
};
