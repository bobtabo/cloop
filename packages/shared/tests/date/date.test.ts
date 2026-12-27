/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import {
  addDays,
  type Clock,
  compareDates,
  formatJapaneseDate,
  formatShortDate,
  formatSlashDate,
  isDateString,
  isOnOrBeforeToday,
  parseSlashDate,
  toJstDate,
  toJstDateTime,
  today,
  tomorrow,
  weekdayLabel,
  weekdayOf,
} from '../../src/date';

const clockAt = (iso: string): Clock => ({ now: () => new Date(iso) });

describe('今日・明日（日本時間）', () => {
  it('日本時間の 0 時で日付が切り替わる', () => {
    // UTC 14:59:59 = 日本時間 23:59:59
    expect(today(clockAt('2026-12-24T14:59:59Z'))).toBe('2026-12-24');
    // UTC 15:00:00 = 日本時間 翌日 0:00:00
    expect(today(clockAt('2026-12-24T15:00:00Z'))).toBe('2026-12-25');
  });

  it('明日は今日の翌日（月末・年末をまたぐ）', () => {
    expect(tomorrow(clockAt('2026-12-31T03:00:00Z'))).toBe('2027-01-01');
    expect(tomorrow(clockAt('2028-02-28T03:00:00Z'))).toBe('2028-02-29');
  });

  it('時計を渡さなければ現在時刻を使う', () => {
    expect(isDateString(today())).toBe(true);
  });

  it('今日以前かどうか', () => {
    const clock = clockAt('2026-12-24T03:00:00Z');
    expect(isOnOrBeforeToday('2026-12-24', clock)).toBe(true);
    expect(isOnOrBeforeToday('2026-12-23', clock)).toBe(true);
    expect(isOnOrBeforeToday('2026-12-25', clock)).toBe(false);
  });
});

describe('日時の変換', () => {
  it('日本時間の日付にする', () => {
    expect(toJstDate(new Date('2026-12-24T15:30:00Z'))).toBe('2026-12-25');
  });

  it('日本時間の ISO 8601 にする（ミリ秒は切り捨てる）', () => {
    expect(toJstDateTime(new Date('2026-12-24T03:00:00.999Z'))).toBe('2026-12-24T12:00:00+09:00');
    expect(toJstDateTime(new Date('2026-12-24T15:05:09Z'))).toBe('2026-12-25T00:05:09+09:00');
  });
});

describe('日付の検証・計算', () => {
  it.each([
    ['2026-12-24', true],
    ['2028-02-29', true],
    ['2026-02-29', false],
    ['2026-13-01', false],
    ['2026-1-01', false],
    ['2026/12/24', false],
    ['', false],
  ])('%s は日付として %s', (value, expected) => {
    expect(isDateString(value)).toBe(expected);
  });

  it('文字列以外は日付でない', () => {
    expect(isDateString(null)).toBe(false);
    expect(isDateString(20261224)).toBe(false);
  });

  it('日数を足す・引く', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-12-24', 0)).toBe('2026-12-24');
  });

  it('日付を比べる', () => {
    expect(compareDates('2026-12-24', '2026-12-25')).toBeLessThan(0);
    expect(compareDates('2026-12-24', '2026-12-24')).toBe(0);
    expect(compareDates('2027-01-01', '2026-12-31')).toBeGreaterThan(0);
  });

  it('0001〜0099 年も 4 桁の年として扱う', () => {
    expect(isDateString('0001-01-01')).toBe(true);
    expect(isDateString('0099-02-29')).toBe(false);
    expect(isDateString('0000-01-01')).toBe(false);
    expect(addDays('0050-12-31', 1)).toBe('0051-01-01');
    expect(weekdayOf('0001-01-01')).toBe(1);
  });

  it('0001〜9999 年を外れる計算・整数でない日数はエラーにする', () => {
    expect(() => addDays('9999-12-31', 1)).toThrow(RangeError);
    expect(() => addDays('0001-01-01', -1)).toThrow(RangeError);
    expect(() => addDays('2026-12-24', Number.NaN)).toThrow(RangeError);
    expect(() => addDays('2026-12-24', Number.POSITIVE_INFINITY)).toThrow(RangeError);
    expect(() => addDays('2026-12-24', 1.5)).toThrow(RangeError);
  });

  it('形式の違う日付はエラーにする', () => {
    expect(() => addDays('2026/12/24', 1)).toThrow(RangeError);
    expect(() => compareDates('2026-02-30', '2026-03-01')).toThrow(RangeError);
  });
});

describe('表示・入力の形式', () => {
  it('曜日', () => {
    expect(weekdayOf('2026-12-24')).toBe(4);
    expect(weekdayLabel('2026-12-24')).toBe('木');
    expect(weekdayLabel('2026-12-27')).toBe('日');
  });

  it('画面の表示用', () => {
    expect(formatJapaneseDate('2026-04-05')).toBe('2026年4月5日');
    expect(formatJapaneseDate('2026-04-15', { weekday: true })).toBe('2026年4月15日（水）');
    expect(formatShortDate('2026-12-21')).toBe('12/21（月）');
  });

  it('入力欄の形との変換', () => {
    expect(formatSlashDate('2026-03-01')).toBe('2026/03/01');
    expect(parseSlashDate('2026/03/01')).toBe('2026-03-01');
    expect(parseSlashDate(' 2026/3/1 ')).toBe('2026-03-01');
    expect(parseSlashDate('2026/02/30')).toBeNull();
    expect(parseSlashDate('2026-03-01')).toBeNull();
    expect(parseSlashDate('')).toBeNull();
  });
});
