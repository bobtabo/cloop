import type { Category, Color, ExternalService, Thickness } from '@cloop/shared';

export * from './repository';

/** 1 つのアイテムの画像の枚数の上限（画像解析・アップロードの 1 回の上限と同じ。#24・#33）。 */
export const MAX_ITEM_IMAGES = 10;
/** 一括登録の件数の上限（画像解析の枚数の上限に合わせる。#33）。 */
export const MAX_ITEMS_PER_CREATE = 10;

/** アイテムの属性（ユーザーが入力・確認する値。#1・#20）。 */
export type ItemAttributes = {
  name: string;
  category: Category;
  color: Color | null;
  pattern: string | null;
  material: string | null;
  thickness: Thickness | null;
  size: string | null;
  brand: string | null;
  purchasePrice: number | null;
  /** 購入日（`YYYY-MM-DD`。今日以前）。 */
  purchaseDate: string | null;
  purchaseShop: string | null;
  memo: string | null;
};

/** アイテムの画像（保存領域のキー）。 */
export type ItemImageRecord = { id: number; storageKey: string };

/** 外部サービスの商品情報（#135 で取得・保存する）。 */
export type ItemProductRecord = {
  service: ExternalService;
  productName: string;
  price: number | null;
  shopName: string | null;
  url: string;
  fetchedAt: Date;
};

/** アイテムの詳細（着用の集計を含む）。 */
export type ItemDetail = ItemAttributes & {
  id: number;
  isFavorite: boolean;
  /** 並び順（先頭が代表画像）。 */
  images: ItemImageRecord[];
  product: ItemProductRecord | null;
  /** 最終着用日（`YYYY-MM-DD`。着用履歴から集計）。 */
  lastWornOn: string | null;
  wearCount: number;
  version: number;
  createdAt: Date;
  updatedAt: Date;
};

/** 一覧の 1 件。 */
export type ItemSummaryRecord = {
  id: number;
  name: string;
  category: Category;
  color: Color | null;
  brand: string | null;
  isFavorite: boolean;
  /** 代表画像のキー（無ければ null）。 */
  imageKey: string | null;
};

/** 一覧の並び替えの対象（#32）。 */
export type ItemSort = 'created_at' | 'name' | 'last_worn_on';
export type SortType = 'asc' | 'desc';

/** 一覧の条件。 */
export type ItemQuery = {
  keyword: string | null;
  categories: readonly Category[];
  favoritesOnly: boolean;
  sort: ItemSort;
  sortType: SortType;
  limit: number;
  /** 前のページの最後の行の位置（カーソルを解いたもの）。 */
  after: ItemCursor | null;
};

/**
 * 一覧のカーソル（前のページの最後の行の並び替えの値と ID。キーセット方式）。
 * 並び替えの条件と一緒に持ち、条件の違うカーソルは受け付けない。
 */
export type ItemCursor = { sort: ItemSort; sortType: SortType; value: string | null; id: number };

/** カーソルを不透明な文字列にする。 */
export function encodeItemCursor(cursor: ItemCursor): string {
  return Buffer.from(JSON.stringify([cursor.sort, cursor.sortType, cursor.value, cursor.id])).toString('base64url');
}

/** カーソルを解く。形の違う・条件の違うカーソルは null。 */
export function decodeItemCursor(text: string, sort: ItemSort, sortType: SortType): ItemCursor | null {
  try {
    const parsed = JSON.parse(Buffer.from(text, 'base64url').toString('utf8')) as unknown;
    if (!Array.isArray(parsed) || parsed.length !== 4) return null;
    const [s, t, value, id] = parsed as unknown[];
    if (s !== sort || t !== sortType) return null;
    if (value !== null && typeof value !== 'string') return null;
    if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) return null;
    return { sort, sortType, value, id };
  } catch {
    return null;
  }
}

/** キーワードを LIKE の部分一致のパターンにする（%・_・\ はそのままの文字として探す）。 */
export function likePattern(keyword: string): string {
  return `%${keyword.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}
