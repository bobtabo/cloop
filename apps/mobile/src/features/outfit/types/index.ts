import type { ImageSourcePropType } from 'react-native';

import type { WornItem } from '@/features/history/types';

/** AI が提案するコーディネート。 */
export type Outfit = {
  id: string;
  image: ImageSourcePropType;
  /** 一覧（おすすめ）に表示するサムネイル */
  thumbnail: ImageSourcePropType;
  description: string;
  tags: string[];
  /**
   * コーデのアイテム（提案時点の内容）。「着用した」で着用履歴に記録する。
   * クローゼットからアイテムを削除しても、提案どおりのアイテムを記録できるよう内容を保持する
   */
  items: WornItem[];
};

/** 提案への評価。 */
export type OutfitFeedback = 'like' | 'dislike';
