/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { isDateString, type DateString } from '@cloop/shared';

/** 着用履歴の並び順の向き。 */
export type WearRecordSortType = 'asc' | 'desc';

/**
 * 着用履歴の一覧の続きを読むカーソル（前のページの最後の行の着用日と ID。キーセット方式）の値オブジェクトクラスです。
 *
 * 並び順の向きも入れ、違う向きのカーソルは受け付けません。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearRecordCursor {
  /**
   * コンストラクタです。
   *
   * @param sortType - 並び順の向き
   * @param wornOn - 最後の行の着用日
   * @param id - 最後の行の着用履歴 ID
   */
  constructor(
    readonly sortType: WearRecordSortType,
    readonly wornOn: DateString,
    readonly id: number,
  ) {}

  /**
   * 不透明な文字列にします。
   *
   * @returns カーソルの文字列
   */
  encode(): string {
    return Buffer.from(JSON.stringify([this.sortType, this.wornOn, this.id])).toString('base64url');
  }

  /**
   * 文字列からカーソルを読みます。
   *
   * @param text - カーソルの文字列
   * @param sortType - いまの並び順の向き
   * @returns カーソル（形が違う・向きが違うときは null）
   */
  static decode(text: string, sortType: WearRecordSortType): WearRecordCursor | null {
    try {
      const parsed = JSON.parse(Buffer.from(text, 'base64url').toString('utf8')) as unknown;
      if (!Array.isArray(parsed) || parsed.length !== 3) return null;
      const [type, wornOn, id] = parsed as unknown[];
      if (type !== sortType || typeof wornOn !== 'string' || !isDateString(wornOn)) return null;
      if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) return null;
      return new WearRecordCursor(sortType, wornOn, id);
    } catch {
      return null;
    }
  }
}
