import { toJstDateTime } from '@cloop/shared';

import type { Item } from '../entity/item';

/** 一覧の並び替えの対象（#32）。 */
export type ItemSort = 'created_at' | 'name' | 'last_worn_on';
/** 並び替えの向き。 */
export type SortType = 'asc' | 'desc';

/**
 * 一覧のカーソル（前のページの最後の行の並び替えの値と ID。キーセット方式）。
 * 並び替えの条件と一緒に持ち、条件の違うカーソルは受け付けない。
 */
export class ItemCursor {
  constructor(
    readonly sort: ItemSort,
    readonly sortType: SortType,
    /** 並び替えの値（未着用の最終着用日は空文字）。 */
    readonly value: string,
    readonly id: number,
  ) {}

  /**
   * アイテムの並び替えの値（DB の並び替えと同じ値にする）。
   * 登録日時は日本時間の `YYYY-MM-DD HH:MM:SS`、未着用の最終着用日は空文字（昇順で先、降順で後）。
   */
  static of(sort: ItemSort, sortType: SortType, item: Item, lastWornOn: string | null): ItemCursor {
    const value =
      sort === 'created_at'
        ? toJstDateTime(item.createdAt).slice(0, 19).replace('T', ' ')
        : sort === 'name'
          ? item.name
          : (lastWornOn ?? '');
    return new ItemCursor(sort, sortType, value, item.requiredId);
  }

  /** 不透明な文字列にする。 */
  encode(): string {
    return Buffer.from(JSON.stringify([this.sort, this.sortType, this.value, this.id])).toString('base64url');
  }

  /** 文字列から戻す。形の違う・条件の違うカーソルは null。 */
  static decode(text: string, sort: ItemSort, sortType: SortType): ItemCursor | null {
    try {
      const parsed = JSON.parse(Buffer.from(text, 'base64url').toString('utf8')) as unknown;
      if (!Array.isArray(parsed) || parsed.length !== 4) return null;
      const [s, t, value, id] = parsed as unknown[];
      if (s !== sort || t !== sortType) return null;
      if (typeof value !== 'string') return null;
      if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) return null;
      return new ItemCursor(sort, sortType, value, id);
    } catch {
      return null;
    }
  }
}
