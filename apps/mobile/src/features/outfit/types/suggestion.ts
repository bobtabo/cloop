/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';

/** ユーザーの提案結果（初回と直前の 1 組）と、提案の条件・提案に使った天気予報。 */
export type SuggestionSet = components['schemas']['SuggestionSet'];

/** 提案の条件。 */
export type SuggestionCondition = components['schemas']['SuggestionCondition'];

/** 1 回の提案結果。 */
export type Suggestion = components['schemas']['Suggestion'];

/** 全身コーディネートの案。 */
export type Outfit = Suggestion['outfits'][number];

/** カテゴリー別の候補。 */
export type CandidateGroup = Suggestion['candidates'][number];

/** 提案に含まれるアイテム。 */
export type SuggestedItem = components['schemas']['SuggestedItem'];

/** 再提案の指定。 */
export type SuggestionRegeneration = components['schemas']['SuggestionRegeneration'];

/** 活動地域。 */
export type RegionCode = NonNullable<SuggestionCondition['region']>;

/** 着用シーン。 */
export type SceneCode = NonNullable<SuggestionCondition['scene']>;

/** 着用したい・避けたいアイテムとして選んだもの。 */
export type { PickedItem } from '@/features/closet';

/** 着用したい・避けたいアイテムを選べる数（提案の API の上限）。 */
export const MAX_PICKED_ITEMS = 10;

/** 着用予定日（#2 §1、今日または明日） */
export const suggestionDays = ['today', 'tomorrow'] as const;
export type SuggestionDay = (typeof suggestionDays)[number];

/**
 * 提案中の段階。
 * 条件を送ったあとは、AI が考え終わるまで状態を問い合わせる
 */
export type SuggestionPhase = 'send' | 'suggest';

/** 提案中の画面に出す段階（% は出さない、#13） */
export const suggestionSteps: readonly { phase: SuggestionPhase; label: string }[] = [
  { phase: 'send', label: '条件の送信' },
  { phase: 'suggest', label: 'コーディネートの考案' },
];
