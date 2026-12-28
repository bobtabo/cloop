/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// コーディネート提案（#2・#35「AI コーディネート提案・再提案」）
// 提案結果はテーブルにせず、ユーザーごとに初回と直前の 1 組をキャッシュに一時的に保持する（#23）

import type { Category, DateString, Region, Scene } from '@cloop/shared';

import type { WeatherForecastVo } from '../weather/valueobject/weather-forecast-vo';

/** 全身のコーディネートの案の数の上限。 */
export const SUGGESTION_OUTFIT_COUNT = 3;

/** カテゴリーごとのアイテムの候補の数の上限。 */
export const SUGGESTION_CANDIDATE_COUNT = 5;

/** AI に渡す着用履歴の件数の上限（新しい順に、収まる分だけ渡す、値は実測して見直す、#35）。 */
export const SUGGESTION_WEAR_HISTORY_LIMIT = 60;

/**
 * 提案結果の保持期間（秒）。
 * 対象日（今日・明日）の提案に使う間だけ保持する（#23）。
 */
export const SUGGESTION_TTL_SECONDS = 2 * 24 * 60 * 60;

/** 提案の条件（活動地域は、省略されたら利用設定の値にしてから保持する）。 */
export type SuggestionCondition = {
  targetDate: DateString;
  region: Region;
  scene: Scene | null;
  wantedItemIds: number[];
  avoidedItemIds: number[];
};

/** 提案したアイテム（提案したときの名前・カテゴリー・代表画像のキー）。 */
export type SuggestedItem = {
  id: number;
  name: string;
  category: Category;
  imageKey: string | null;
};

/** 全身のコーディネートの案。 */
export type Outfit = { items: SuggestedItem[]; reason: string };

/** カテゴリーごとのアイテムの候補。 */
export type CandidateGroup = { category: Category; items: SuggestedItem[] };

/** 1 回の提案の結果（全身のコーディネートの案と、カテゴリーごとの候補）。 */
export type Suggestion = { outfits: Outfit[]; candidates: CandidateGroup[] };

/**
 * ユーザーの提案結果（初回と直前の 1 組）。
 * weather は提案に使った天気予報。
 * suggestionId は、この組を作った提案のジョブ ID（再提案のジョブが、登録時と同じ組に効くかを確かめる、応答には出さない）。
 */
export type SuggestionSet = {
  suggestionId: string;
  condition: SuggestionCondition;
  weather: WeatherForecastVo;
  initial: Suggestion;
  latest: Suggestion;
};
