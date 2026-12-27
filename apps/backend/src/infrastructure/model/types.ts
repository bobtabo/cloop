/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// DBML から生成するスキーマ（schema.ts）が使う列の型（手で書くもの）。
import { customType } from 'drizzle-orm/mysql-core';

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

/**
 * Date を、日本時間の MySQL の日時の文字列（`YYYY-MM-DD HH:MM:SS[.fff]`）にします。
 *
 * @param value - 日時
 * @param fsp - 秒の小数の桁数
 * @returns MySQL の日時の文字列
 */
export function toJstSqlDateTime(value: Date, fsp = 0): string {
  if (Number.isNaN(value.getTime())) {
    throw new RangeError('日時が正しくありません');
  }
  const text = new Date(value.getTime() + JST_OFFSET_MS).toISOString().replace('T', ' ');
  return fsp > 0 ? text.slice(0, 20 + Math.min(fsp, 3)) : text.slice(0, 19);
}

/**
 * 日本時間の MySQL の日時の文字列を、Date にします。
 *
 * @param value - MySQL の日時の文字列
 * @returns 日時
 */
export function fromJstSqlDateTime(value: string): Date {
  return new Date(`${value.replace(' ', 'T')}+09:00`);
}

type JstDateTimeConfig = { fsp?: number };

/**
 * 日本時間で読み書きする日時の列の型を作ります。
 *
 * @param sqlType - 列の型（datetime・timestamp）
 * @returns 列の型を作る関数
 */
const jstDateTimeType = (sqlType: 'datetime' | 'timestamp') =>
  customType<{ data: Date; driverData: string; config: JstDateTimeConfig }>({
    dataType: (config) => (config?.fsp ? `${sqlType}(${config.fsp})` : sqlType),
    toDriver: (value) => toJstSqlDateTime(value),
    fromDriver: (value) => fromJstSqlDateTime(value),
  });

/**
 * 日本時間で保存する datetime（#20「日時は日本時間で保存する」）。
 * Drizzle の datetime（mode: 'date'）は DB の値を UTC とみなして読み書きするため、日本時間で変換する型を使う。
 * 接続のセッションのタイムゾーンも +09:00 にする（CURRENT_TIMESTAMP を日本時間にするため。persistence/connection）。
 */
export const jstDatetime = jstDateTimeType('datetime');

/** 日本時間で読み書きする timestamp（MySQL が UTC で持ち、セッションのタイムゾーン +09:00 で変換する）。 */
export const jstTimestamp = jstDateTimeType('timestamp');
