import type { ImageSourcePropType } from 'react-native';

/** AI が提案するコーディネート。 */
export type Outfit = {
  id: string;
  image: ImageSourcePropType;
  /** 一覧（おすすめ）に表示するサムネイル */
  thumbnail: ImageSourcePropType;
  description: string;
  tags: string[];
};

/** 提案への評価。 */
export type OutfitFeedback = 'like' | 'dislike';
