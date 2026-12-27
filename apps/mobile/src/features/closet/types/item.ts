/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category, type CodeOf, type Color, type ExternalService } from '@cloop/shared';
import type { ImageSourcePropType } from 'react-native';

/** カテゴリー（区分値のコード。表示名は Category.label で取る）。 */
export type ItemCategory = CodeOf<typeof Category>;
export const itemCategories = Category.codes;

/** カラー（区分値のコード。表示名・見本の色は Color で取る）。 */
export type ItemColor = CodeOf<typeof Color>;

/** クローゼットの一覧で使う絞り込み（all はすべて）。 */
export type CategoryFilter = 'all' | ItemCategory;
export const categoryFilters: readonly CategoryFilter[] = ['all', 'tops', 'bottoms', 'outer'];

/**
 * 絞り込みの表示名を返します。
 *
 * @param filter - 絞り込み
 * @returns 表示名
 */
export const categoryFilterLabel = (filter: CategoryFilter) => (filter === 'all' ? 'すべて' : Category.label(filter));

/** 服（アイテム）。 */
export type Item = {
  id: string;
  name: string;
  category: ItemCategory;
  color: ItemColor;
  material: string;
  brand: string;
  /** 購入価格（円）。ユーザーが入力する（外部サービスの販売価格とは別） */
  purchasePrice?: number;
  /** 購入日（YYYY-MM-DD）。ユーザーが入力する */
  purchaseDate?: string;
  /** 一覧・詳細の写真。未登録なら「画像なし」を表示する */
  image?: ImageSourcePropType;
  /** 詳細画面で切り替える写真。未指定なら image のみ */
  detailImages?: ItemDetailImage[];
  /** 外部サービスから取得した商品情報（未取得なら無し） */
  product?: ProductInfo;
};

/** 外部サービス（楽天市場・Yahoo!ショッピング）の商品検索 API で取得できる商品情報。 */
export type ProductInfo = {
  service: CodeOf<typeof ExternalService>;
  /** 販売価格（円）。取得時点の価格で、購入価格とは限らない（#5 §4） */
  price: number;
  shopName: string;
  /** 商品ページの URL */
  url: string;
  /** 取得日（YYYY-MM-DD） */
  fetchedAt: string;
};

/** 詳細画面の写真。部分を拡大して見せる場合は zoom を指定する。 */
export type ItemDetailImage = {
  source: ImageSourcePropType;
  zoom?: { scale: number; originX: number; originY: number };
};

/** アイテムの追加・編集で入力する項目。 */
export type ItemInput = Pick<Item, 'name' | 'category' | 'color' | 'material' | 'brand'>;

/** アイテムの編集で入力する項目（購入価格・購入日を含む）。 */
export type ItemEditInput = ItemInput & Pick<Item, 'purchasePrice' | 'purchaseDate'>;
