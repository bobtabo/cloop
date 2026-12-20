import type { ImageSourcePropType } from 'react-native';

import type { Item, ItemCategory } from '@/features/closet/types';
import type { WearScene, WearWeather, WornItem } from '@/features/history/types';
import type { Region } from '@/features/mypage/types';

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

/** 着用予定日（#2 §1。今日または明日） */
export const suggestionDays = ['today', 'tomorrow'] as const;
export type SuggestionDay = (typeof suggestionDays)[number];

/** 提案方式（#2 §2.3） */
export type SuggestionMethod = 'candidates' | 'outfit';

/** 提案条件（#2 §2.2） */
export type SuggestionConditions = {
  day: SuggestionDay;
  area: Region;
  scene: WearScene;
  /** 着用したいアイテム（任意） */
  wantItemIds: string[];
  /** 避けたいアイテム（任意） */
  avoidItemIds: string[];
  method: SuggestionMethod;
};

/** 対象日の天気予報 */
export type Forecast = WearWeather;

/** アイテム候補の提案（カテゴリごとの候補） */
export type CandidateGroup = {
  category: ItemCategory;
  items: Item[];
};

/** 全身コーディネートの提案 */
export type Proposal = {
  id: string;
  items: Item[];
  /** 提案のポイント */
  points: string[];
};

/** 再提案のパターン（#2 §3.1） */
export type ReproposalPattern = 'all' | 'change' | 'keep';

/** コーディネート提案中の段階（#2 §5 の流れ：情報の収集・整理 → AI の分析・判断 → 提案結果・理由の生成） */
export const suggestionSteps = ['天気・条件の確認', 'クローゼット・着用履歴の分析', 'コーディネートの考案'] as const;
