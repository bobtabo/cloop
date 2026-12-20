import type { ImageSourcePropType } from 'react-native';

export const itemCategories = ['トップス', 'ボトムス', 'アウター', 'シューズ', '小物'] as const;
export type ItemCategory = (typeof itemCategories)[number];

/** クローゼットの一覧で使う絞り込み。 */
export const categoryFilters = ['すべて', 'トップス', 'ボトムス', 'アウター'] as const;
export type CategoryFilter = (typeof categoryFilters)[number];

/** 服（アイテム）。 */
export type Item = {
  id: string;
  name: string;
  category: ItemCategory;
  color: string;
  material: string;
  season: string;
  brand: string;
  /** 一覧・詳細の写真。未登録なら「画像なし」を表示する */
  image?: ImageSourcePropType;
  /** 詳細画面で切り替える写真。未指定なら image のみ */
  detailImages?: ItemDetailImage[];
};

/** 詳細画面の写真。部分を拡大して見せる場合は zoom を指定する。 */
export type ItemDetailImage = {
  source: ImageSourcePropType;
  zoom?: { scale: number; originX: number; originY: number };
};

/** アイテムの追加・編集で入力する項目。 */
export type ItemInput = Pick<Item, 'name' | 'category' | 'color' | 'material' | 'season' | 'brand'>;
